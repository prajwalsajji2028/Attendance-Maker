import React, { useState, useEffect } from 'react';
import { Layers, Calendar, GripVertical, Trash2, ShieldAlert, Printer } from 'lucide-react';
import ConfirmModal from './ConfirmModal';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TimetableCanvas = ({ showToast }) => {
  const [classes, setClasses] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [allotments, setAllotments] = useState([]);
  const [timetable, setTimetable] = useState([]); // state of assigned slots

  const getSubjectCount = (subjectId) => {
    return timetable.filter(slot => slot.subject_id === subjectId).length;
  };

  // Selection states
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // Drag over tracking
  const [dragOverCell, setDragOverCell] = useState(null); // format: { day, slotId }

  // Overwrite modal state
  const [overwriteModal, setOverwriteModal] = useState({
    isOpen: false,
    pendingAssign: null // store payload to re-fire with overwrite: true
  });

  const loadData = async () => {
    try {
      const [cRes, tsRes] = await Promise.all([
        fetch('/api/classes'),
        fetch('/api/time-slots')
      ]);
      const cData = await cRes.json();
      const tsData = await tsRes.json();

      setClasses(cData);
      setTimeSlots(tsData);

      if (cData.length > 0) {
        setSelectedClassId(cData[0].id.toString());
        if (cData[0].sections && cData[0].sections.length > 0) {
          setSelectedSectionId(cData[0].sections[0].id.toString());
        }
      }
    } catch (err) {
      showToast('Error loading timetable assets.', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Fetch section's active allotments and current timetable slots
  const fetchTimetableDetails = async () => {
    if (!selectedSectionId) {
      setAllotments([]);
      setTimetable([]);
      return;
    }
    try {
      const [allotRes, ttRes] = await Promise.all([
        fetch(`/api/allotments/section/${selectedSectionId}`),
        fetch(`/api/timetable/${selectedSectionId}`)
      ]);
      if (allotRes.ok && ttRes.ok) {
        const allotData = await allotRes.json();
        const ttData = await ttRes.json();
        setAllotments(allotData);
        setTimetable(ttData);
      } else {
        showToast('Failed to load timetable states.', 'error');
      }
    } catch (err) {
      showToast('Network error loading timetable configurations.', 'error');
    }
  };

  useEffect(() => {
    fetchTimetableDetails();
  }, [selectedSectionId]);

  const handleClassChange = (e) => {
    const classId = e.target.value;
    setSelectedClassId(classId);
    const targetClass = classes.find(c => c.id.toString() === classId);
    if (targetClass && targetClass.sections && targetClass.sections.length > 0) {
      setSelectedSectionId(targetClass.sections[0].id.toString());
    } else {
      setSelectedSectionId('');
    }
  };

  // Drag and Drop implementation
  const handleDragStart = (e, allot) => {
    e.dataTransfer.effectAllowed = 'move';
    const dragData = {
      teacher_id: allot.teacher_id,
      subject_id: allot.subject_id,
      teacher_name: allot.teacher_name,
      subject_name: allot.subject_name,
      subject_code: allot.subject_code
    };
    e.dataTransfer.setData('text/plain', JSON.stringify(dragData));
  };

  const handleDragOver = (e, day, slotId) => {
    e.preventDefault();
    setDragOverCell({ day, slotId });
  };

  const handleDragLeave = () => {
    setDragOverCell(null);
  };

  const handleDrop = async (e, day, slotId) => {
    e.preventDefault();
    setDragOverCell(null);
    
    const rawData = e.dataTransfer.getData('text/plain');
    if (!rawData) return;

    try {
      const cardData = JSON.parse(rawData);
      await requestAssignment({
        day_of_week: day,
        time_slot_id: slotId,
        section_id: parseInt(selectedSectionId, 10),
        teacher_id: cardData.teacher_id,
        subject_id: cardData.subject_id
      });
    } catch (err) {
      console.error("Drop error", err, "rawData:", rawData);
      showToast('Could not process drop action.', 'error');
    }
  };

  const requestAssignment = async (payload) => {
    try {
      const res = await fetch('/api/timetable/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        if (data.conflict) {
          // Rule B Overwrite check triggered
          setOverwriteModal({
            isOpen: true,
            pendingAssign: payload
          });
        } else if (data.success) {
          // Successfully assigned slot!
          updateTimetableState(data.slot);
          showToast('Slot assigned successfully!', 'success');
        }
      } else {
        // Rule A (Double-booking) or generic validation fail
        showToast(data.error || 'Scheduling failed.', 'error');
      }
    } catch (err) {
      showToast('Connection error during slot allocation.', 'error');
    }
  };

  const confirmOverwrite = async () => {
    const payload = { ...overwriteModal.pendingAssign, overwrite: true };
    setOverwriteModal({ isOpen: false, pendingAssign: null });
    try {
      const res = await fetch('/api/timetable/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        updateTimetableState(data.slot);
        showToast('Slot overwritten successfully!', 'success');
      } else {
        showToast(data.error || 'Failed to overwrite slot.', 'error');
      }
    } catch (err) {
      showToast('Connection error during slot overwrite.', 'error');
    }
  };

  const cancelOverwrite = () => {
    setOverwriteModal({ isOpen: false, pendingAssign: null });
  };

  const updateTimetableState = (newSlot) => {
    setTimetable(prev => {
      // Filter out any existing assignment in the same cell
      const filtered = prev.filter(item => 
        !(item.day_of_week === newSlot.day_of_week && item.time_slot_id === newSlot.time_slot_id)
      );
      return [...filtered, newSlot];
    });
  };

  const handleClearCell = async (day, slotId) => {
    try {
      const res = await fetch('/api/timetable/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day_of_week: day,
          time_slot_id: slotId,
          section_id: parseInt(selectedSectionId, 10)
        })
      });
      if (res.ok) {
        setTimetable(prev => prev.filter(item => !(item.day_of_week === day && item.time_slot_id === slotId)));
        showToast('Slot cleared.', 'success');
      } else {
        showToast('Failed to clear slot.', 'error');
      }
    } catch (err) {
      showToast('Network error while clearing slot.', 'error');
    }
  };

  const handleClearGrid = async () => {
    if (!selectedSectionId) return;
    const confirmClear = window.confirm(
      "Are you sure you want to clear the entire timetable grid for this section? This action cannot be undone."
    );
    if (!confirmClear) return;

    try {
      const res = await fetch('/api/timetable/clear-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section_id: parseInt(selectedSectionId, 10)
        })
      });
      if (res.ok) {
        setTimetable([]);
        showToast('Timetable grid cleared successfully.', 'success');
      } else {
        showToast('Failed to clear timetable grid.', 'error');
      }
    } catch (err) {
      showToast('Network error while clearing timetable grid.', 'error');
    }
  };

  const handleExportPDF = () => {
    try {
      showToast('Opening compilation print page for PDF generation...', 'success');
      window.open('?print', '_blank');
    } catch (err) {
      showToast('Failed to open PDF compilation print page.', 'error');
    }
  };

  const getSlotDetails = (day, slotId) => {
    return timetable.find(t => t.day_of_week === day && t.time_slot_id === slotId);
  };

  const activeClass = classes.find(c => c.id.toString() === selectedClassId);
  const activeSections = activeClass ? activeClass.sections : [];
  const selectedSection = activeSections.find(s => s.id.toString() === selectedSectionId);

  return (
    <div className="flex flex-col gap-6 animate-slide-in">
      
      {/* Top selection bar */}
      <div className="glass p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-md font-semibold text-white">Interactive Planner</h2>
            <p className="text-xs text-gray-400">Drag teacher-subject pairs into the weekly calendar grid</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto select-none">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-400">Class:</span>
            <select
              value={selectedClassId}
              onChange={handleClassChange}
              className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer [&>option]:bg-[#0B0F19] [&>option]:text-white"
            >
              {classes.length === 0 ? (
                <option value="">No Classes</option>
              ) : (
                classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-400">Section:</span>
            <select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer [&>option]:bg-[#0B0F19] [&>option]:text-white"
              disabled={activeSections.length === 0}
            >
              {activeSections.length === 0 ? (
                <option value="">No Sections</option>
              ) : (
                activeSections.map(s => (
                  <option key={s.id} value={s.id}>Section {s.name}</option>
                ))
              )}
            </select>
          </div>

          {selectedSectionId && timetable.length > 0 && (
            <button
              onClick={handleClearGrid}
              className="ml-2 px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-600 hover:text-white hover:border-rose-600 text-rose-300 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-rose-500/5 hover:shadow-rose-600/10"
              title="Clear entire timetable grid for this section"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Grid
            </button>
          )}

          <button
            onClick={handleExportPDF}
            className="ml-2 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-indigo-300 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-indigo-500/5 hover:shadow-indigo-600/10"
            title="Export all timetables and schedules to PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Card Tray */}
        <div className="w-full lg:w-64 shrink-0 flex flex-col gap-4">
          <div className="glass p-4 rounded-2xl flex flex-col gap-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Allotted Teachers</h3>
            <p className="text-[10px] text-gray-500 leading-normal">Drag these cards into empty time slots in the grid.</p>
            
            <div className="flex flex-col gap-2 max-h-[450px] overflow-y-auto pr-1">
              {allotments.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-6 text-center border border-dashed border-white/5 rounded-xl">
                  <p className="text-xs text-gray-500">No teachers allotted to Section {selectedSection?.name || '?'}.</p>
                  <p className="text-[10px] text-gray-600 mt-1">Configure allotments in the Section-Teacher Allotment Panel first.</p>
                </div>
              ) : (
                allotments.map((allot) => {
                  const count = getSubjectCount(allot.subject_id);
                  const remaining = Math.max(0, 5 - count);
                  const isLimitReached = remaining === 0;

                  return (
                    <div
                      key={allot.id}
                      draggable={!isLimitReached}
                      onDragStart={(e) => {
                        if (isLimitReached) {
                          e.preventDefault();
                          return;
                        }
                        handleDragStart(e, allot);
                      }}
                      className={`glass-card p-3 rounded-xl flex items-center gap-2 group transition-all ${
                        isLimitReached 
                          ? 'opacity-40 cursor-not-allowed border-rose-500/10' 
                          : 'cursor-grab active:cursor-grabbing hover:border-indigo-500/30'
                      }`}
                    >
                      <div className={`p-1 ${isLimitReached ? 'text-gray-600' : 'text-gray-500 group-hover:text-indigo-400'}`}>
                        <GripVertical className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-bold text-white truncate">{allot.teacher_name}</h4>
                          <span className={`shrink-0 px-1.5 py-0.5 rounded text-[8px] font-bold font-mono ${
                            isLimitReached 
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' 
                              : remaining === 1
                                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 animate-pulse'
                                : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {isLimitReached ? 'Limit' : `${remaining} Rem`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] text-gray-300 truncate">{allot.subject_name}</span>
                          <span className="shrink-0 px-1 py-0.2 bg-purple-500/10 text-purple-300 border border-purple-500/20 rounded text-[8px] font-mono font-bold">
                            {allot.subject_code}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Weekly Timetable Grid */}
        <div className="flex-1 overflow-x-auto glass p-6 rounded-2xl">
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
                    // LUNCH BREAK ROW: spans all columns, greyed-out and rejects drags
                    return (
                      <tr key={slot.id} className="h-16">
                        <td className="p-3 text-xs font-bold text-amber-400 border-b border-white/5 bg-amber-500/5 select-none font-mono">
                          {slot.start_time} - {slot.end_time}
                        </td>
                        <td 
                          colSpan={DAYS_OF_WEEK.length} 
                          className="lunch-break-pattern p-3 text-center border-b border-white/5 select-none"
                        >
                          <div className="flex items-center justify-center gap-2 text-gray-500">
                            <ShieldAlert className="w-4 h-4 text-gray-600" />
                            <span className="text-xs font-bold uppercase tracking-widest font-mono">LUNCH BREAK / REST PERIOD</span>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={slot.id} className="group/row">
                      {/* Time slot column */}
                      <td className="p-3 text-xs font-bold text-indigo-400 border-b border-white/5 bg-indigo-500/5 select-none font-mono">
                        {slot.start_time} - {slot.end_time}
                      </td>

                      {/* Day cells */}
                      {DAYS_OF_WEEK.map((day) => {
                        const cellData = getSlotDetails(day, slot.id);
                        const isOver = dragOverCell?.day === day && dragOverCell?.slotId === slot.id;

                        return (
                          <td
                            key={day}
                            onDragOver={(e) => handleDragOver(e, day, slot.id)}
                            onDragLeave={handleDragLeave}
                            onDrop={(e) => handleDrop(e, day, slot.id)}
                            className={`p-2 border-b border-white/5 min-h-[70px] relative transition-all duration-200 ${
                              isOver 
                                ? 'bg-indigo-600/10 border-2 border-dashed border-indigo-500/50' 
                                : 'bg-transparent'
                            }`}
                          >
                            {cellData ? (
                              <div className="glass-card-active p-2 rounded-xl flex items-start justify-between gap-1 animate-slide-in relative group/card border">
                                <div className="min-w-0 flex-1">
                                  <h4 className="text-[11px] font-bold text-white truncate leading-tight">
                                    {cellData.teacher_name}
                                  </h4>
                                  <p className="text-[10px] text-indigo-300 truncate mt-0.5">
                                    {cellData.subject_name}
                                  </p>
                                  <span className="inline-block mt-1 px-1 py-0.2 bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 rounded text-[8px] font-mono leading-none">
                                    {cellData.subject_code}
                                  </span>
                                </div>
                                <button
                                  onClick={() => handleClearCell(day, slot.id)}
                                  className="p-1 text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors opacity-0 group-hover/card:opacity-100 shrink-0 cursor-pointer"
                                  title="Clear Slot"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="h-12 flex items-center justify-center border border-dashed border-white/5 rounded-xl select-none pointer-events-none">
                                <span className="text-[10px] text-gray-600 font-medium tracking-wide uppercase opacity-0 group-hover/row:opacity-100 transition-opacity">
                                  Empty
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
      </div>

      {/* Overwrite Confirmation dialog */}
      <ConfirmModal
        isOpen={overwriteModal.isOpen}
        title="Replace Slot Assignment?"
        message="This time slot is currently occupied. Overwriting it will replace the existing teacher-subject allocation with the new card details."
        onConfirm={confirmOverwrite}
        onCancel={cancelOverwrite}
      />
    </div>
  );
};

export default TimetableCanvas;
