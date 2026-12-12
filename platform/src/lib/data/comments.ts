import { query, transaction } from "@/lib/db";
import type { Comment, Role } from "@/types";

export async function getComments(profileId: string, viewerId?: string, role: Role = "user") {
  const auth = viewerId ? { userId: viewerId, role } : null;
  const rows = await query<Comment>(
    `select c.*, u.display_name as author_name, u.username as author_username, u.avatar_asset_id as author_avatar,
      (select count(*)::int from comment_reactions r where r.comment_id = c.id and r.value = 1) as likes,
      (select count(*)::int from comment_reactions r where r.comment_id = c.id and r.value = -1) as dislikes,
      (select r.value from comment_reactions r where r.comment_id = c.id and r.user_id = $2::uuid) as my_reaction
     from comments c join users u on u.id = c.user_id
     where c.profile_id = $1::uuid and (c.status = 'visible' or c.user_id = $2::uuid or $3 = 'admin')
     order by c.created_at asc`,
    [profileId, viewerId ?? "00000000-0000-0000-0000-000000000000", role],
    auth,
  );

  const byId = new Map<string, Comment>();
  for (const row of rows) byId.set(row.id, { ...row, replies: [] });
  const roots: Comment[] = [];
  for (const comment of byId.values()) {
    if (!comment.parent_id) {
      roots.push(comment);
      continue;
    }
    const parent = byId.get(comment.parent_id);
    if (parent) parent.replies!.push(comment);
  }
  const sort = (items: Comment[]) => {
    items.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0) || String(a.created_at).localeCompare(String(b.created_at)));
    items.forEach((item) => sort(item.replies ?? []));
  };
  sort(roots);
  return roots;
}

function spamScore(body: string) {
  const links = body.match(/https?:\/\//g)?.length ?? 0;
  const repeats = body.match(/(.)\1{9,}/g)?.length ?? 0;
  return links * 3 + repeats * 2;
}

export async function addComment(
  profileId: string,
  userId: string,
  body: string,
  parentId: string | null,
): Promise<string> {
  if (spamScore(body) >= 6) throw new Error("Сообщение похоже на спам");
  return transaction(async (client) => {
    const recent = await client.query<{ count: string }>(
      `select count(*)::text as count from comments
       where user_id = $1::uuid and created_at > now() - interval '60 seconds'`, [userId]);
    if (Number(recent[0]?.count ?? 0) >= 4) throw new Error("Слишком много комментариев. Подождите минуту");
    if (parentId) {
      const parents = await client.query<{ profile_id: string }>("select profile_id from comments where id = $1::uuid", [parentId]);
      if (!parents[0] || parents[0].profile_id !== profileId) throw new Error("Неверный родительский комментарий");
    }
    const inserted = await client.query<{ id: string }>(
      `insert into comments(profile_id, user_id, parent_id, body) values ($1::uuid,$2::uuid,$3::uuid,$4) returning id`,
      [profileId, userId, parentId, body],
    );
    const commentId = inserted[0].id;
    const profile = await client.query<{ owner_id: string; name: string; slug: string; type_slug: string }>(
      `select p.owner_id, p.name, p.slug, t.slug as type_slug from public_profiles p
       join profile_types t on t.id = p.type_id where p.id = $1::uuid`, [profileId]);
    const author = await client.query<{ display_name: string }>("select display_name from users where id = $1::uuid", [userId]);
    const name = author[0]?.display_name ?? "Пользователь";
    const url = profile[0] ? `/${profile[0].type_slug}/${profile[0].slug}#comment-${commentId}` : "/";
    if (profile[0] && profile[0].owner_id !== userId) {
      await client.query(
        `select create_notification($1::uuid, 'profile_comment', $2::text, $3::text, $4::jsonb)`,
        [profile[0].owner_id, "Новый комментарий", `${name} прокомментировал(а) «${profile[0].name}»`,
          JSON.stringify({ url, profileId, commentId })],
      );
    }
    if (parentId) {
      const parent = await client.query<{ user_id: string }>("select user_id from comments where id = $1::uuid", [parentId]);
      const parentAuthor = parent[0]?.user_id;
      if (parentAuthor && parentAuthor !== userId && parentAuthor !== profile[0]?.owner_id) {
        await client.query(
          `select create_notification($1::uuid, 'comment_reply', $2::text, $3::text, $4::jsonb)`,
          [parentAuthor, "Ответ на комментарий", `${name} ответил(а) вам в обсуждении «${profile[0]?.name ?? "профиля"}»`,
            JSON.stringify({ url, profileId, commentId })],
        );
      }
    }
    return commentId;
  }, { userId, role: "user" });
}

export async function updateComment(commentId: string, userId: string, body: string) {
  if (spamScore(body) >= 6) throw new Error("Сообщение похоже на спам");
  await query(
    "update comments set body = $2, updated_at = now(), edited_at = now() where id = $1::uuid and user_id = $3::uuid",
    [commentId, body, userId],
    { userId, role: "user" },
  );
}

export async function removeComment(commentId: string, userId: string, role: Role) {
  if (role !== "admin") {
    await query("update comments set status='removed', body='[комментарий удалён автором]', updated_at=now() where id=$1::uuid and user_id=$2::uuid",
      [commentId, userId], { userId, role });
    return;
  }
  await query("update comments set status='removed', body='[комментарий удалён модератором]', updated_at=now() where id=$1::uuid",
    [commentId], { userId, role });
}

export async function reactToComment(commentId: string, userId: string, value: 1 | -1) {
  return transaction(async (client) => {
    const existing = await client.query<{ value: number }>(
      "select value from comment_reactions where comment_id = $1::uuid and user_id = $2::uuid", [commentId, userId]);
    if (existing[0]?.value === value) {
      await client.query("delete from comment_reactions where comment_id = $1::uuid and user_id = $2::uuid", [commentId, userId]);
      return 0;
    }
    await client.query(
      `insert into comment_reactions(comment_id, user_id, value) values ($1::uuid,$2::uuid,$3)
       on conflict (comment_id, user_id) do update set value = excluded.value`,
      [commentId, userId, value]);
    return value;
  }, { userId, role: "user" });
}

export async function moderateComment(commentId: string, status: "visible" | "hidden", adminId: string) {
  await query("update comments set status = $2, updated_at = now() where id = $1::uuid", [commentId, status],
    { userId: adminId, role: "admin" });
  await query("insert into audit_log(actor_id, action, target_type, target_id) values ($1::uuid,$2,'comment',$3::uuid)",
    [adminId, status === "visible" ? "comment_unhide" : "comment_hide", commentId],
    { userId: adminId, role: "admin" });
}

export async function reportContent(input: {
  reporterId: string;
  profileId: string | null;
  commentId: string | null;
  reason: string;
  details: string;
}) {
  await query(
    `insert into reports(reporter_id, profile_id, comment_id, reason, details)
     values ($1::uuid,$2::uuid,$3::uuid,$4,$5)`,
    [input.reporterId, input.profileId, input.commentId, input.reason, input.details],
    { userId: input.reporterId, role: "user" },
  );
}

export async function getMyComments(userId: string) {
  return query<Comment & { profile_name: string; profile_slug: string; type_slug: string }>(
    `select c.*, p.name as profile_name, p.slug as profile_slug, t.slug as type_slug
     from comments c join public_profiles p on p.id = c.profile_id
     join profile_types t on t.id = p.type_id
     where c.user_id = $1::uuid order by c.created_at desc limit 100`, [userId], { userId, role: "user" });
}
