import type { ProfileCard } from "@/types";

const contactLabels: Record<string, string> = { email: "Email", phone: "Телефон", city: "Город" };

/** Строки сведений профиля: специализация, направление, инструменты, контакты. */
export function ProfileInfo({ profile }: { profile: ProfileCard }) {
  const contacts = Object.entries(profile.contacts).filter(([, value]) => value);
  return (
    <dl className="info-list">
      {profile.details.specialization && <div className="info-list__row"><dt>Специализация</dt><dd>{profile.details.specialization}</dd></div>}
      {profile.details.genre && <div className="info-list__row"><dt>Направление</dt><dd>{profile.details.genre}</dd></div>}
      {profile.details.tools?.length ? <div className="info-list__row"><dt>Инструменты</dt><dd>{profile.details.tools.join(", ")}</dd></div> : null}
      {contacts.map(([key, value]) => (
        <div className="info-list__row" key={key}>
          <dt>{contactLabels[key] ?? key}</dt>
          <dd>{key === "email" ? <a href={`mailto:${value}`}>{value}</a> : value}</dd>
        </div>
      ))}
    </dl>
  );
}
