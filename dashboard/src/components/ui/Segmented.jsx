export default function Segmented({ options, value, onChange, ariaLabel }) {
  return (
    <div className="seg" role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} disabled={o.disabled} title={o.title}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
