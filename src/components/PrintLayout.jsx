import React, { useState, useEffect } from 'react';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const PrintLayout = ({ showToast }) => {
  const [sections, setSections] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [timetableSlots, setTimetableSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPrintData = async () => {
      try {
        const [cRes, tRes, tsRes, ttRes] = await Promise.all([
          fetch('/api/classes'),
          fetch('/api/teachers'),
          fetch('/api/time-slots'),
          fetch('/api/timetable-all')
        ]);

        const classesData = await cRes.json();
        const teachersData = await tRes.json();
        const slotsData = await tsRes.json();
        const timetableData = await ttRes.json();

        // Flatten sections from classes
        const allSections = [];
        classesData.forEach(c => {
          if (c.sections && c.sections.length > 0) {
            c.sections.forEach(s => {
              allSections.push({
                ...s,
                class_name: c.name
              });
            });
          }
        });

        setSections(allSections);
        setTeachers(teachersData);
        setTimeSlots(slotsData);
        setTimetableSlots(timetableData);
        setLoading(false);

        // Auto trigger print after a short render delay
        setTimeout(() => {
          window.print();
        }, 1200);

      } catch (err) {
        showToast('Error compiling print data.', 'error');
        setLoading(false);
      }
    };

    loadPrintData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-white text-gray-800 flex flex-col items-center justify-center p-12">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-sm font-semibold tracking-wide uppercase text-gray-500">Compiling Timetables & Schedules...</p>
        <p className="text-xs text-gray-400 mt-1">Please wait, the PDF print dialog will open automatically.</p>
      </div>
    );
  }

  return (
    <div className="print-root min-h-screen bg-white text-gray-900 p-8 font-sans">
      
      {/* Styles for print mode */}
      <style>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
          }
          .page-break {
            page-break-after: always;
            break-after: page;
          }
          /* Hide non-print stuff if any */
          .no-print {
            display: none !important;
          }
        }
        .print-table th, .print-table td {
          border: 1px solid #c7d2fe;
          padding: 8px;
          text-align: left;
          vertical-align: top;
        }
        .print-table th {
          background-color: #f8fafc;
          font-weight: 700;
          color: #1e1b4b;
        }
      `}</style>

      {/* PART 1: SECTION TIMETABLES */}
      {sections.map((sec) => {
        return (
          <div key={`section-${sec.id}`} className="page-break mb-12 last:mb-0">
            {/* Header Block */}
            <div className="border-b-2 border-indigo-900 pb-3 mb-6 flex justify-between items-end">
              <div>
                <h1 className="text-2xl font-extrabold text-indigo-950 uppercase tracking-tight">Chronos Timetable</h1>
                <p className="text-xs text-indigo-600 font-mono tracking-widest uppercase mt-0.5">Academic Session Schedule</p>
              </div>
              <div className="text-right">
                <h2 className="text-lg font-bold text-indigo-950">{sec.class_name}</h2>
                <p className="text-sm font-semibold text-gray-600">Section {sec.name}</p>
              </div>
            </div>

            {/* Weekly Timetable Table */}
            <table className="w-full border-collapse print-table">
              <thead>
                <tr>
                  <th className="w-32 text-xs uppercase tracking-wider">Time Slot</th>
                  {DAYS_OF_WEEK.map(day => (
                    <th key={day} className="text-xs uppercase tracking-wider">{day}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timeSlots.map((slot) => {
                  if (slot.is_break === 1) {
                    return (
                      <tr key={`sec-${sec.id}-slot-${slot.id}`} className="bg-amber-50/50">
                        <td className="text-xs font-bold font-mono text-amber-800 bg-amber-50">
                          {slot.start_time} - {slot.end_time}
                        </td>
                        <td colSpan={DAYS_OF_WEEK.length} className="text-center font-bold text-[10px] tracking-widest text-amber-800 bg-amber-50 uppercase font-mono">
                          LUNCH BREAK / REST PERIOD
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={`sec-${sec.id}-slot-${slot.id}`} className="h-16">
                      <td className="text-xs font-bold font-mono text-indigo-900 bg-slate-50">
                        {slot.start_time} - {slot.end_time}
                      </td>
                      {DAYS_OF_WEEK.map((day) => {
                        const tSlot = timetableSlots.find(
                          ts => ts.section_id === sec.id &&
                                ts.day_of_week.toLowerCase() === day.toLowerCase() &&
                                ts.time_slot_id === slot.id
                        );

                        return (
                          <td key={day} className="text-[10px] min-h-[50px] leading-tight">
                            {tSlot ? (
                              <div className="flex flex-col gap-0.5">
                                <span className="font-bold text-indigo-950">{tSlot.subject_name}</span>
                                <span className="font-mono text-gray-500 font-semibold text-[8px] tracking-wide">
                                  {tSlot.subject_code}
                                </span>
                                <span className="text-gray-600 font-medium italic mt-0.5">
                                  {tSlot.teacher_name}
                                </span>
                              </div>
                            ) : (
                              <span className="text-gray-300 italic">Free</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}

      {/* PART 2: TEACHER SCHEDULES */}
      {teachers.map((teacher) => {
        // Filter timetable slots for this teacher
        const teacherSlots = timetableSlots.filter(ts => ts.teacher_id === teacher.id);
        const uniqueClasses = [...new Set(teacherSlots.map(s => `${s.class_name}-${s.section_name}`))];

        return (
          <div key={`teacher-${teacher.id}`} className="page-break mb-12 last:mb-0">
            {/* Header Block */}
            <div className="border-b-2 border-purple-900 pb-3 mb-6 flex justify-between items-end">
              <div>
                <h1 className="text-2xl font-extrabold text-purple-950 uppercase tracking-tight">Chronos Faculty Schedule</h1>
                <p className="text-xs text-purple-600 font-mono tracking-widest uppercase mt-0.5">Weekly Teaching Schedule</p>
              </div>
              <div className="text-right">
                <h2 className="text-lg font-bold text-purple-950">{teacher.name}</h2>
                <p className="text-xs font-semibold text-gray-600 font-mono">{teacher.email}</p>
              </div>
            </div>

            {/* Teaching stats summary for print layout */}
            <div className="mb-4 text-xs flex gap-6 text-gray-700 bg-purple-50 p-2.5 rounded-lg border border-purple-100">
              <div>
                <span className="font-semibold text-purple-900">Total Lectures:</span> {teacherSlots.length} Periods / week
              </div>
              <div>
                <span className="font-semibold text-purple-900">Assigned Classes:</span> {uniqueClasses.length === 0 ? 'None' : uniqueClasses.join(', ')}
              </div>
            </div>

            {/* Weekly Schedule Table */}
            <table className="w-full border-collapse print-table">
              <thead>
                <tr>
                  <th className="w-32 text-xs uppercase tracking-wider">Time Slot</th>
                  {DAYS_OF_WEEK.map(day => (
                    <th key={day} className="text-xs uppercase tracking-wider">{day}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timeSlots.map((slot) => {
                  if (slot.is_break === 1) {
                    return (
                      <tr key={`t-${teacher.id}-slot-${slot.id}`} className="bg-amber-50/50">
                        <td className="text-xs font-bold font-mono text-amber-800 bg-amber-50">
                          {slot.start_time} - {slot.end_time}
                        </td>
                        <td colSpan={DAYS_OF_WEEK.length} className="text-center font-bold text-[10px] tracking-widest text-amber-800 bg-amber-50 uppercase font-mono">
                          LUNCH BREAK / REST PERIOD
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={`t-${teacher.id}-slot-${slot.id}`} className="h-16">
                      <td className="text-xs font-bold font-mono text-purple-900 bg-slate-50">
                        {slot.start_time} - {slot.end_time}
                      </td>
                      {DAYS_OF_WEEK.map((day) => {
                        const cellData = teacherSlots.find(
                          ts => ts.day_of_week.toLowerCase() === day.toLowerCase() &&
                                ts.time_slot_id === slot.id
                        );

                        return (
                          <td key={day} className="text-[10px] min-h-[50px] leading-tight">
                            {cellData ? (
                              <div className="flex flex-col gap-0.5">
                                <span className="font-bold text-purple-950">
                                  {cellData.class_name} - Section {cellData.section_name}
                                </span>
                                <span className="font-mono text-gray-500 font-semibold text-[8px] tracking-wide">
                                  {cellData.subject_code}
                                </span>
                                <span className="text-gray-600 font-medium italic mt-0.5">
                                  {cellData.subject_name}
                                </span>
                              </div>
                            ) : (
                              <span className="text-gray-300 italic">Free</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
};

export default PrintLayout;
