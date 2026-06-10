async function run() {
  try {
    const res = await fetch("http://localhost:5000/api/timetable/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        day_of_week: "Monday",
        time_slot_id: 6,
        section_id: 10,
        teacher_id: 12,
        subject_id: 7
      })
    });
    console.log("Status:", res.status);
    console.log("Body:", await res.json());
  } catch (err) {
    console.error(err);
  }
}
run();
