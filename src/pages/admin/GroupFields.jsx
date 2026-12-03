// The organising group form fields (Phase 11), shared by Admin → Groups and group drafts (Phase 33).
const GroupFields = ({ value, onChange }) => {
  const set = (key, v) => onChange({ ...value, [key]: v });
  const link = (key, v) => onChange({ ...value, links: { ...value.links, [key]: v } });
  return (
    <>
      <div className="admin-inline admin-inline-4">
        <label>
          Name
          <input
            required
            value={value.name}
            maxLength={80}
            onChange={(e) => set('name', e.target.value)}
            placeholder="e.g. Delhi Run Crew"
          />
        </label>
        <label>
          Emoji
          <input value={value.emoji} maxLength="8" onChange={(e) => set('emoji', e.target.value)} />
        </label>
        <label>
          Colour
          <input type="color" value={value.color} onChange={(e) => set('color', e.target.value)} />
        </label>
        <label>
          Instagram
          <input
            value={value.links.instagram}
            onChange={(e) => link('instagram', e.target.value)}
            placeholder="@handle or profile link"
          />
        </label>
      </div>
      <div className="admin-inline">
        <label>
          WhatsApp (or any group link)
          <input
            value={value.links.whatsapp}
            onChange={(e) => link('whatsapp', e.target.value)}
            placeholder="https://… (WhatsApp, Telegram, any link)"
          />
        </label>
        <label>
          Website
          <input
            value={value.links.website}
            onChange={(e) => link('website', e.target.value)}
            placeholder="https://…"
          />
        </label>
      </div>
      <label>
        What they do
        <textarea
          rows={2}
          maxLength={600}
          value={value.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="Easy 5k runs every Sunday, all paces welcome."
        />
      </label>
    </>
  );
};

export default GroupFields;
