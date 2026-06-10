import React, { useState, useEffect } from 'react';
import { User, Calendar, Clock, BookOpen, GraduationCap, ShieldAlert } from 'lucide-react';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TeacherSchedule = ({ showToast }) => {
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [timeSlots, setTimeSlots] = useState([]);
  const [schedule, setSchedule] = useState([]); // Array of slots this teacher is teaching

  const loadInitialData = async () => {
    try {
      const [tRes, tsRes] = await Promise.all([
        fetch('/api/teachers'),
        fetch('/api/time-slots')
      ]);
      const tData = await tRes.json();
      const tsData = await tsRes.json();

      setTeachers(tData);
      setTimeSlots(tsData);

      if (tData.length > 0) {
        setSelectedTeacherId(tData[0].id.toString());
      }
    } catch (err) {
      showToast('Error loading directory assets.', 'error');
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const fetchTeacherSchedule = async () => {
    if (!selectedTeacherId) {
      setSchedule([]);
      return;
    }
    try {
      const res = await fetch(`/api/timetable/teacher/${selectedTeacherId}`);
      if (res.ok) {
        const data = await res.json();
        setSchedule(data);
      } else {
        showToast('Failed to load teacher schedule.', 'error');
      }
    } catch (err) {
      showToast('Network error loading teacher schedule.', 'error');
    }
  };

  useEffect(() => {
    fetchTeacherSchedule();
  }, [selectedTeacherId]);

  const getSlotDetails = (day, slotId) => {
    return schedule.find(s => s.day_of_week === day && s.time_slot_id === slotId);
  };

  const selectedTeacher = teachers.find(t => t.id.toString() === selectedTeacherId);

  // Statistics
  const totalWeeklyPeriods = schedule.length;
  const uniqueSubjectCodes = [...new Set(schedule.map(s => s.subject_code))];
  const uniqueClasses = [...new Set(schedule.map(s => `${s.class_name}-${s.section_name}`))];

  return (
    <div className="flex flex-col gap-6 animate-slide-in">
      
      {/* Top Selection Bar */}
      <div className="glass p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-md font-semibold text-white">Faculty Schedule Viewer</h2>
            <p className="text-xs text-gray-400">View weekly schedules and allotments for each faculty member</p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto select-none">
          <span className="text-xs font-semibold text-gray-400">Select Teacher:</span>
          <select
            value={selectedTeacherId}
            onChange={(e) => setSelectedTeacherId(e.target.value)}
            className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer w-full md:w-64 [&>option]:bg-[#0B0F19] [&>option]:text-white"
          >
            {teachers.length === 0 ? (
              <option value="">No Teachers Available</option>
            ) : (
              teachers.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))
            )}
          </select>
        </div>
      </div>

      {selectedTeacher && (
        <>
          {/* Summary Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass p-4 rounded-2xl flex items-center gap-4">
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/10">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Weekly Lectures</p>
                <p className="text-xl font-bold text-white mt-0.5">{totalWeeklyPeriods} Periods</p>
              </div>
            </div>

            <div className="glass p-4 rounded-2xl flex items-center gap-4">
              <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/10">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Allotted Courses</p>
                <p className="text-xl font-bold text-white mt-0.5">
                  {uniqueSubjectCodes.length === 0 ? 'None' : uniqueSubjectCodes.join(', ')}
                </p>
              </div>
            </div>

            <div className="glass p-4 rounded-2xl flex items-center gap-4">
              <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/10">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Allotted Classes</p>
                <p className="text-sm font-bold text-white mt-0.5 truncate max-w-[200px]" title={uniqueClasses.join(', ')}>
                  {uniqueClasses.length === 0 ? 'None' : uniqueClasses.join(', ')}
                </p>
              </div>
            </div>
          </div>

          {/* Weekly Timetable Grid */}
          <div className="glass p-6 rounded-2xl overflow-x-auto">
            <div className="min-w-[800px]">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="w-40 text-left p-3 text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-white/10">Time Slot</th>
                    {DAYS_OF_WEEK.map(day => (
                      <th key={day} className="text-left p-3 text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-white/10">{day}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeSlots.map((slot) => {
                    if (slot.is_break === 1) {
                      return (
                        <tr key={slot.id} className="h-16">
                          <td className="p-3 text-xs font-bold text-amber-400 border-b border-white/5 bg-amber-500/5 select-none font-mono">
                            {slot.start_time} - {slot.end_time}
                          </td>
                          <td colSpan={DAYS_OF_WEEK.length} className="lunch-break-pattern p-3 text-center border-b border-white/5 select-none">
                            <div className="flex items-center justify-center gap-2 text-gray-500">
                              <ShieldAlert className="w-4 h-4 text-gray-600" />
                              <span className="text-xs font-bold uppercase tracking-widest font-mono">LUNCH BREAK / REST PERIOD</span>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={slot.id}>
                        {/* Time slot column */}
                        <td className="p-3 text-xs font-bold text-indigo-400 border-b border-white/5 bg-indigo-500/5 select-none font-mono">
                          {slot.start_time} - {slot.end_time}
                        </td>

                        {/* Day cells */}
                        {DAYS_OF_WEEK.map((day) => {
                          const cellData = getSlotDetails(day, slot.id);

                          return (
                            <td key={day} className="p-2 border-b border-white/5 min-h-[70px] relative transition-all duration-200">
                              {cellData ? (
                                <div className="glass-card-active p-2 rounded-xl flex flex-col gap-1 border border-indigo-500/30">
                                  <h4 className="text-[11px] font-bold text-white truncate leading-tight">
                                    {cellData.class_name} - {cellData.section_name}
                                  </h4>
                                  <p className="text-[10px] text-indigo-300 truncate">
                                    {cellData.subject_name}
                                  </p>
                                  <span className="inline-block px-1 py-0.2 bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 rounded text-[8px] font-mono leading-none w-max">
                                    {cellData.subject_code}
                                  </span>
                                </div>
                              ) : (
                                <div className="h-12 flex items-center justify-center border border-dashed border-white/5 rounded-xl select-none">
                                  <span className="text-[9px] text-gray-600 font-medium tracking-wide uppercase">
                                    Free
                                  </span>
                                </div>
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
          </div>
        </>
      )}

      {teachers.length === 0 && (
        <div className="glass p-12 text-center rounded-2xl border border-dashed border-white/10">
          <GraduationCap className="w-12 h-12 text-gray-600 mx-auto mb-4 animate-bounce" />
          <h3 className="text-md font-semibold text-white">No Teachers Found</h3>
          <p className="text-xs text-gray-400 mt-1">Please add teachers and configure slots first in the Configuration dashboard.</p>
        </div>
      )}
    </div>
  );
};

export default TeacherSchedule;
