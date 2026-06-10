async function run() {
  try {
    const allotRes = await fetch('http://localhost:5000/api/allotments/section/10');
    console.log('Allotments status:', allotRes.status);
    const allotData = await allotRes.json();
    console.log('Allotments data:', allotData);

    const ttRes = await fetch('http://localhost:5000/api/timetable/10');
    console.log('Timetable status:', ttRes.status);
    const ttData = await ttRes.json();
    console.log('Timetable data:', ttData);
  } catch (err) {
    console.error('Fetch error:', err);
  }
}
run();
