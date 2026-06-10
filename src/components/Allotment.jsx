import React, { useState, useEffect } from 'react';
import { Network, Plus, Trash2, Award, User, BookOpen, Layers } from 'lucide-react';

const Allotment = ({ showToast }) => {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  // Selected state
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  
  // Allotments list for the active teacher
  const [activeAllotments, setActiveAllotments] = useState([]);

  // Fetch initial data (classes, teachers, subjects)
  const loadInitialData = async () => {
    try {
      const [cRes, tRes, sRes] = await Promise.all([
        fetch('/api/classes'),
        fetch('/api/teachers'),
        fetch('/api/subjects')
      ]);

      const [cData, tData, sData] = await Promise.all([
        cRes.json(),
        tRes.json(),
        sRes.json()
      ]);

      setClasses(cData);
      setTeachers(tData);
      setSubjects(sData);

      // Auto select first teacher
      if (tData.length > 0) {
        setSelectedTeacherId(tData[0].id.toString());
      }
      // Auto select first class and section if available
      if (cData.length > 0) {
        setSelectedClassId(cData[0].id.toString());
        if (cData[0].sections && cData[0].sections.length > 0) {
          setSelectedSectionId(cData[0].sections[0].id.toString());
        }
      }
    } catch (err) {
      showToast('Error loading configuration data.', 'error');
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Fetch allotments whenever selectedTeacherId changes
  const fetchAllotmentsForTeacher = async () => {
    if (!selectedTeacherId) {
      setActiveAllotments([]);
      return;
    }
    try {
      const res = await fetch(`/api/allotments/teacher/${selectedTeacherId}`);
      if (res.ok) {
        const data = await res.json();
        setActiveAllotments(data);
      } else {
        showToast('Failed to load allotments for the selected teacher.', 'error');
      }
    } catch (err) {
      showToast('Network error loading teacher allotments.', 'error');
    }
  };

  useEffect(() => {
    fetchAllotmentsForTeacher();
  }, [selectedTeacherId]);

  // Handle class selection change (update section dropdown)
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

  const handleAddAllotment = async (e) => {
    e.preventDefault();
    if (!selectedTeacherId) {
      showToast('Please select a valid teacher.', 'warning');
      return;
    }
    if (!selectedSectionId) {
      showToast('Please select a section.', 'warning');
      return;
    }

    const teacherRecord = teachers.find(t => t.id.toString() === selectedTeacherId);
    if (!teacherRecord || !teacherRecord.subject_id) {
      showToast('Selected teacher does not have a pre-configured teaching subject.', 'warning');
      return;
    }

    const targetClass = classes.find(c => c.id.toString() === selectedClassId);
    const targetSection = targetClass?.sections?.find(s => s.id.toString() === selectedSectionId);

    try {
      const res = await fetch('/api/allotments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section_id: parseInt(selectedSectionId, 10),
          teacher_id: parseInt(selectedTeacherId, 10),
          subject_id: teacherRecord.subject_id
        })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        fetchAllotmentsForTeacher();
        showToast(`Allotted ${teacherRecord.name} to ${targetClass.name}-${targetSection.name}!`, 'success');
      } else {
        showToast(data.error || 'Failed to add allotment.', 'error');
      }
    } catch (err) {
      showToast('Network error while saving allotments.', 'error');
    }
  };

  const handleDeleteAllotment = async (id) => {
    try {
      const res = await fetch(`/api/allotments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setActiveAllotments(prev => prev.filter(a => a.id !== id));
        showToast('Allotment deleted successfully.', 'success');
      } else {
        showToast('Failed to delete allotment.', 'error');
      }
    } catch (err) {
      showToast('Network error while deleting allotment.', 'error');
    }
  };

  // Find active data objects
  const selectedTeacher = teachers.find(t => t.id.toString() === selectedTeacherId);
  const activeClass = classes.find(c => c.id.toString() === selectedClassId);
  const activeSections = activeClass ? activeClass.sections : [];

  return (
    <div className="flex flex-col lg:flex-row gap-8 animate-slide-in">
      
      {/* Selection & Form Column */}
      <div className="w-full lg:w-1/3 flex flex-col gap-6 shrink-0">
        
        {/* TEACHER SELECTOR & STATIC SUBJECT DISPLAY */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center gap-3 border-b border-white/10 pb-3">
            <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-md font-semibold text-white">Select Teacher</h2>
              <p className="text-xs text-gray-400">Choose a teacher to schedule</p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-400 font-medium">Choose Teacher</label>
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition-colors w-full cursor-pointer [&>option]:bg-[#0B0F19] [&>option]:text-white"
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

            {/* STATIC SUBJECT DISPLAY */}
            {selectedTeacher && (
              <div className="p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-gray-400 font-mono tracking-wider uppercase">Teaching Subject</p>
                  <p className="text-sm font-semibold text-indigo-300 mt-0.5">{selectedTeacher.subject_name || 'Not Configured'}</p>
                </div>
                {selectedTeacher.subject_code && (
                  <span className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded text-xs font-mono font-bold">
                    {selectedTeacher.subject_code}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ALLOTMENT BUILDER FORM */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center gap-3 border-b border-white/10 pb-3">
            <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-md font-semibold text-white">Allot Class & Section</h2>
              <p className="text-xs text-gray-400">Map this teacher to a specific section</p>
            </div>
          </div>

          <form onSubmit={handleAddAllotment} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-400 font-medium">Select Class</label>
              <select
                value={selectedClassId}
                onChange={handleClassChange}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 transition-colors w-full cursor-pointer [&>option]:bg-[#0B0F19] [&>option]:text-white"
                required
              >
                <option value="">-- Choose Class --</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-400 font-medium">Select Section</label>
              <select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 transition-colors w-full cursor-pointer [&>option]:bg-[#0B0F19] [&>option]:text-white"
                disabled={activeSections.length === 0}
                required
              >
                <option value="">-- Choose Section --</option>
                {activeSections.map(s => (
                  <option key={s.id} value={s.id}>Section {s.name}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-purple-600/10"
              disabled={!selectedTeacherId || !selectedSectionId}
            >
              <Plus className="w-4 h-4" /> Link Class & Section
            </button>
          </form>
        </div>

      </div>

      {/* Management Grid Column */}
      <div className="w-full flex-1 glass p-6 rounded-2xl flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Allotments Registry {selectedTeacher ? `— ${selectedTeacher.name}` : ''}
            </h2>
            <p className="text-xs text-gray-400">Class sections assigned to this lecturer</p>
          </div>
          <span className="px-3 py-1 bg-white/5 border border-white/10 text-gray-300 rounded-full text-xs font-mono font-medium">
            {activeAllotments.length} Mapped Section(s)
          </span>
        </div>

        <div className="flex-1 overflow-y-auto max-h-[500px] pr-1">
          {activeAllotments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center gap-2">
              <Layers className="w-12 h-12 text-gray-600 animate-pulse" />
              <h4 className="text-sm font-semibold text-gray-400 mt-2">No mappings exist for this teacher</h4>
              <p className="text-xs text-gray-500 max-w-xs">Use the left side panels to link classes and sections. Once mapped, the teacher will automatically appear in the timetable canvas sidebar for those sections.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activeAllotments.map((allot) => (
                <div key={allot.id} className="glass-card p-4 rounded-xl flex items-start justify-between group">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-lg">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white leading-none">
                          {allot.class_name} - Section {allot.section_name}
                        </h4>
                        <p className="text-[10px] text-gray-500 mt-0.5">Assigned Target Section</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-lg">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-gray-300 leading-none">{allot.subject_name}</h4>
                        <span className="inline-block mt-1 px-1.5 py-0.5 bg-purple-500/10 border border-purple-500/20 text-purple-300 rounded text-[9px] font-mono font-semibold">
                          {allot.subject_code}
                        </span>
                      </div>
                    </div>

                    {/* Scheduled Times List */}
                    <div className="mt-2 border-t border-white/5 pt-2">
                      <p className="text-[10px] text-gray-500 font-mono tracking-wider uppercase mb-1">Scheduled Hours</p>
                      {allot.scheduled_slots && allot.scheduled_slots.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {allot.scheduled_slots.map((slot, sIdx) => (
                            <span 
                              key={sIdx}
                              className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded text-[9px] font-mono leading-none"
                            >
                              {slot.day_of_week.substring(0, 3)} ({slot.start_time.split(' ')[0]})
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10px] text-gray-600 italic">Not scheduled in grid yet</p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteAllotment(allot.id)}
                    className="p-2 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg opacity-80 group-hover:opacity-100 transition-all cursor-pointer"
                    title={`Delete Allotment for ${allot.class_name}-${allot.section_name}`}
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default Allotment;
