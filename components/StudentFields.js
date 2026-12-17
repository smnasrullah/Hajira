import { DAYS, parseDays } from "@/lib/time";

function Field({ label, name, type = "text", ph = "", req = false, hint, value, wide, autoComplete }) {
  return (
    <label className={`field ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      <input className="input" type={type} name={name} placeholder={ph} required={req} defaultValue={value ?? ""} autoComplete={autoComplete} inputMode={type === "tel" ? "tel" : undefined} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export default function StudentFields({ student = {} }) {
  const days = parseDays(student.days ?? "6,1,3");
  return (
    <div className="form">
      <fieldset className="fieldset">
        <legend>Student</legend>
        <div className="form-grid">
          <Field label="Full name" name="name" req ph="e.g. Rahim Uddin" value={student.name} autoComplete="off" />
          <Field label="Subject" name="subject" ph="e.g. Mathematics" value={student.subject} />
          <Field label="School or class" name="school" ph="e.g. Class 9, Dhaka College" value={student.school} />
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend>Lesson schedule</legend>
        <div className="form-grid">
          <div className="field wide">
            <span id="days-label">Lesson days</span>
            <div className="days" role="group" aria-labelledby="days-label">
              {DAYS.map((d) => (
                <label key={d.v} className="daypick"><input type="checkbox" name="days" value={d.v} defaultChecked={days.has(d.v)} /><span>{d.l}</span></label>
              ))}
            </div>
            <small>Attendance is expected on these days. You can still record an extra lesson on any other day.</small>
          </div>
          <Field label="Lesson time" name="time" type="time" value={student.time || "16:00"} hint="Attendance can be edited until 24 hours after this time." />
          <Field label="First lesson date" name="joined" type="date" value={student.joined} hint="Attendance is counted from this day. Leave empty for today." />
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend>Contact</legend>
        <div className="form-grid">
          <Field label="Student phone" name="phone" type="tel" ph="01XXXXXXXXX" value={student.phone} autoComplete="off" />
          <Field label="Guardian name" name="guardian" value={student.guardian} autoComplete="off" />
          <Field label="Guardian phone" name="guardianPhone" type="tel" ph="01XXXXXXXXX" value={student.guardianPhone} autoComplete="off" />
          <label className="field wide"><span>Notes</span><textarea className="textarea" name="notes" rows={3} defaultValue={student.notes || ""} placeholder="Anything worth remembering about this student" /></label>
        </div>
      </fieldset>
    </div>
  );
}
