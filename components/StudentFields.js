export default function StudentFields({ student = {}, batches = [] }) {
  const F = ({ label, name, type = "text", ph = "", req = false }) => (
    <label className="fld"><span>{label}</span><input className="inp" type={type} name={name} placeholder={ph} required={req} defaultValue={student[name] || ""} /></label>
  );
  return (
    <div className="fgrid">
      <F label="Full name *" name="name" req ph="e.g. Rahim Uddin" />
      <label className="fld"><span>Class</span>
        <select className="inp" name="batchId" defaultValue={student.batchId || ""}>
          <option value="">No class yet</option>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <F label="Student phone" name="phone" ph="01XXXXXXXXX" />
      <F label="School / grade" name="school" ph="e.g. Class 9, Dhaka College" />
      <F label="Guardian name" name="guardian" />
      <F label="Guardian phone" name="guardianPhone" ph="01XXXXXXXXX" />
      <F label="Joined on (attendance counts from here)" name="joined" type="date" />
      <label className="fld wide"><span>Notes</span><textarea className="inp" name="notes" rows={3} defaultValue={student.notes || ""} placeholder="Anything worth remembering about this student" /></label>
    </div>
  );
}
