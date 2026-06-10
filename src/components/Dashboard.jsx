import React, { useState, useEffect } from 'react';
import { User, BookOpen, Layers, Clock, Plus, Trash2, ShieldAlert } from 'lucide-react';

const Dashboard = ({ showToast }) => {
  // Lists
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);

  // Form states
  const [teacherForm, setTeacherForm] = useState({ name: '', email: '' });
  const [subjectForm, setSubjectForm] = useState({ name: '', subject_code: '' });
  
  // Class builder state
  const [className, setClassName] = useState('');
  const [sectionInput, setSectionInput] = useState('');
  const [sectionsList, setSectionsList] = useState(['A', 'B']); // default helper

  // Time slot builder state
  const [timeSlotForm, setTimeSlotForm] = useState({ start_time: '', end_time: '', is_break: false });

  // Fetch all configuration lists
  const fetchData = async () => {
    try {
      const [tRes, sRes, cRes, tsRes] = await Promise.all([
        fetch('/api/teachers'),
        fetch('/api/subjects'),
        fetch('/api/classes'),
        fetch('/api/time-slots')
      ]);

      const [tData, sData, cData, tsData] = await Promise.all([
        tRes.json(),
        sRes.json(),
        cRes.json(),
        tsRes.json()
      ]);

      setTeachers(tData);
      setSubjects(sData);
      setClasses(cData);
      setTimeSlots(tsData);
    } catch (err) {
      showToast('Failed to load dashboard data. Check backend server.', 'error');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // CRUD Actions - Teachers
  const handleAddTeacher = async (e) => {
    e.preventDefault();
    if (!teacherForm.name.trim() || !teacherForm.email.trim() || !teacherForm.subject_id) {
      showToast('Please fill in Name, Email, and select a Subject.', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teacherForm)
      });
      const data = await res.json();
      if (res.ok) {
        setTeachers(prev => [...prev, data].sort((a,b) => a.name.localeCompare(b.name)));
        setTeacherForm({ name: '', email: '', subject_id: '' });
        showToast('Teacher added successfully!', 'success');
      } else {
        showToast(data.error || 'Failed to add teacher.', 'error');
      }
    } catch (err) {
      showToast('Network error while adding teacher.', 'error');
    }
  };

  const handleDeleteTeacher = async (id) => {
    try {
      const res = await fetch(`/api/teachers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setTeachers(prev => prev.filter(t => t.id !== id));
        showToast('Teacher deleted successfully.', 'success');
      } else {
        showToast('Failed to delete teacher.', 'error');
      }
    } catch (err) {
      showToast('Network error while deleting teacher.', 'error');
    }
  };

  // CRUD Actions - Subjects
  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!subjectForm.name.trim() || !subjectForm.subject_code.trim()) return;
    try {
      const res = await fetch('/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subjectForm)
      });
      const data = await res.json();
      if (res.ok) {
        setSubjects(prev => [...prev, data].sort((a,b) => a.name.localeCompare(b.name)));
        setSubjectForm({ name: '', subject_code: '' });
        showToast('Subject added successfully!', 'success');
      } else {
        showToast(data.error || 'Failed to add subject.', 'error');
      }
    } catch (err) {
      showToast('Network error while adding subject.', 'error');
    }
  };

  const handleDeleteSubject = async (id) => {
    try {
      const res = await fetch(`/api/subjects/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSubjects(prev => prev.filter(s => s.id !== id));
        showToast('Subject deleted successfully.', 'success');
      } else {
        showToast('Failed to delete subject.', 'error');
      }
    } catch (err) {
      showToast('Network error while deleting subject.', 'error');
    }
  };

  // CRUD Actions - Classes & Sections
  const handleAddSectionChip = (e) => {
    e.preventDefault();
    const cleanSection = sectionInput.trim().toUpperCase();
    if (!cleanSection) return;
    if (sectionsList.includes(cleanSection)) {
      showToast('Section tag already added.', 'warning');
      return;
    }
    setSectionsList([...sectionsList, cleanSection]);
    setSectionInput('');
  };

  const handleRemoveSectionChip = (sec) => {
    setSectionsList(sectionsList.filter(s => s !== sec));
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    if (!className.trim()) {
      showToast('Please enter a class name.', 'warning');
      return;
    }
    if (sectionsList.length === 0) {
      showToast('Please add at least one section (e.g. "A").', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ className: className.trim(), sections: sectionsList })
      });
      const data = await res.json();
      if (res.ok) {
        // Fetch fresh classes with sections since we group them
        fetchData();
        setClassName('');
        setSectionsList(['A', 'B']);
        showToast('Class and Sections created!', 'success');
      } else {
        showToast(data.error || 'Failed to create class.', 'error');
      }
    } catch (err) {
      showToast('Network error while saving class.', 'error');
    }
  };

  const handleDeleteClass = async (id) => {
    try {
      const res = await fetch(`/api/classes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setClasses(prev => prev.filter(c => c.id !== id));
        showToast('Class deleted successfully.', 'success');
      } else {
        showToast('Failed to delete class.', 'error');
      }
    } catch (err) {
      showToast('Network error while deleting class.', 'error');
    }
  };

  const handleDeleteSection = async (id) => {
    try {
      const res = await fetch(`/api/sections/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
        showToast('Section deleted successfully.', 'success');
      } else {
        showToast('Failed to delete section.', 'error');
      }
    } catch (err) {
      showToast('Network error while deleting section.', 'error');
    }
  };

  // CRUD Actions - Time Slots
  const handleAddTimeSlot = async (e) => {
    e.preventDefault();
    if (!timeSlotForm.start_time || !timeSlotForm.end_time) return;
    
    // Format times into nice AM/PM if raw inputs are 24hr
    const formatTime = (timeStr) => {
      if (!timeStr.includes(':')) return timeStr;
      const [hourStr, minStr] = timeStr.split(':');
      let hour = parseInt(hourStr, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      hour = hour % 12;
      hour = hour ? hour : 12; // 0 should be 12
      const padHour = hour < 10 ? '0' + hour : hour;
      return `${padHour}:${minStr} ${ampm}`;
    };

    const payload = {
      start_time: formatTime(timeSlotForm.start_time),
      end_time: formatTime(timeSlotForm.end_time),
      is_break: timeSlotForm.is_break
    };

    try {
      const res = await fetch('/api/time-slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setTimeSlots(prev => [...prev, data]);
        setTimeSlotForm({ start_time: '', end_time: '', is_break: false });
        showToast('Time slot added successfully!', 'success');
      } else {
        showToast(data.error || 'Failed to add time slot.', 'error');
      }
    } catch (err) {
      showToast('Network error while adding time slot.', 'error');
    }
  };

  const handleDeleteTimeSlot = async (id) => {
    try {
      const res = await fetch(`/api/time-slots/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setTimeSlots(prev => prev.filter(ts => ts.id !== id));
        showToast('Time slot deleted.', 'success');
      } else {
        showToast('Failed to delete time slot.', 'error');
      }
    } catch (err) {
      showToast('Network error while deleting time slot.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 animate-slide-in">
      
      {/* 1. TEACHERS CONFIG PANEL */}
      <div className="glass p-6 rounded-2xl flex flex-col gap-6">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Teachers Directory</h2>
            <p className="text-xs text-gray-400">Manage lecturing faculty details</p>
          </div>
        </div>

        <form onSubmit={handleAddTeacher} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-400 font-medium">Full Name</label>
              <input
                type="text"
                placeholder="e.g. Dr. Ada Lovelace"
                value={teacherForm.name}
                onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-gray-500"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-400 font-medium">Email Address</label>
              <input
                type="email"
                placeholder="e.g. ada@college.edu"
                value={teacherForm.email}
                onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors w-full placeholder:text-gray-500"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-400 font-medium">Teaching Subject</label>
              <select
                value={teacherForm.subject_id || ''}
                onChange={(e) => setTeacherForm({ ...teacherForm, subject_id: e.target.value })}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition-colors w-full cursor-pointer [&>option]:bg-[#0B0F19] [&>option]:text-white"
                required
              >
                <option value="">-- Choose Subject --</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name} [{s.subject_code}]</option>
                ))}
              </select>
            </div>
          </div>
          <button 
            type="submit" 
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/10"
          >
            <Plus className="w-4 h-4" /> Add Teacher
          </button>
        </form>

        <div className="max-h-[300px] overflow-y-auto pr-1 flex flex-col gap-2">
          {teachers.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">No teachers added yet.</p>
          ) : (
            teachers.map((teacher) => (
              <div key={teacher.id} className="glass-card flex items-center justify-between p-3 rounded-xl">
                <div>
                  <h4 className="text-sm font-semibold text-white">{teacher.name}</h4>
                  <p className="text-xs text-gray-400">{teacher.email}</p>
                  {teacher.subject_name && (
                    <span className="inline-block mt-1 px-1.5 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded text-[9px] font-semibold">
                      {teacher.subject_name} [{teacher.subject_code}]
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteTeacher(teacher.id)}
                  className="p-2 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                  title="Remove Teacher"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. SUBJECTS CONFIG PANEL */}
      <div className="glass p-6 rounded-2xl flex flex-col gap-6">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Course Subjects</h2>
            <p className="text-xs text-gray-400">Manage academic course catalog</p>
          </div>
        </div>

        <form onSubmit={handleAddSubject} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-gray-400 font-medium">Subject Name</label>
            <input
              type="text"
              placeholder="e.g. Mathematics"
              value={subjectForm.name}
              onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
              className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors placeholder:text-gray-500"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-gray-400 font-medium">Subject Code</label>
            <div className="relative flex">
              <input
                type="text"
                placeholder="e.g. MATH101"
                value={subjectForm.subject_code}
                onChange={(e) => setSubjectForm({ ...subjectForm, subject_code: e.target.value })}
                className="bg-white/5 border border-white/10 text-white rounded-xl pl-4 pr-12 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors w-full placeholder:text-gray-500"
                required
              />
              <button 
                type="submit" 
                className="absolute right-1 top-1 bottom-1 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>

        <div className="max-h-[300px] overflow-y-auto pr-1 flex flex-col gap-2">
          {subjects.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">No subjects added yet.</p>
          ) : (
            subjects.map((subject) => (
              <div key={subject.id} className="glass-card flex items-center justify-between p-3 rounded-xl">
                <div>
                  <h4 className="text-sm font-semibold text-white">{subject.name}</h4>
                  <span className="inline-block mt-0.5 px-2 py-0.5 bg-purple-500/10 border border-purple-500/20 text-purple-300 rounded text-[10px] font-mono font-semibold">
                    {subject.subject_code}
                  </span>
                </div>
                <button
                  onClick={() => handleDeleteSubject(subject.id)}
                  className="p-2 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                  title="Remove Subject"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 3. CLASS & SECTION BUILDER */}
      <div className="glass p-6 rounded-2xl flex flex-col gap-6">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-xl">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Class & Section Builder</h2>
            <p className="text-xs text-gray-400">Assemble classes and section buckets</p>
          </div>
        </div>

        <form onSubmit={handleSaveClass} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-gray-400 font-medium">Class Name</label>
            <input
              type="text"
              placeholder="e.g. Class 11 or B.Tech CS"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-cyan-500 transition-colors placeholder:text-gray-500"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs text-gray-400 font-medium">Add Sections (Press enter to add chip)</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. A, B, C"
                value={sectionInput}
                onChange={(e) => setSectionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddSectionChip(e);
                  }
                }}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-cyan-500 transition-colors flex-1 placeholder:text-gray-500"
              />
              <button
                type="button"
                onClick={handleAddSectionChip}
                className="px-3 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-xl transition-colors text-sm font-semibold"
              >
                Add
              </button>
            </div>

            {/* Chips Container */}
            <div className="flex flex-wrap gap-2 p-3 bg-black/20 rounded-xl border border-white/5 min-h-[50px] items-center">
              {sectionsList.length === 0 ? (
                <span className="text-xs text-gray-500">No section tags added yet. Type and press Add.</span>
              ) : (
                sectionsList.map((sec) => (
                  <span 
                    key={sec} 
                    className="flex items-center gap-1.5 px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 rounded-lg text-xs font-semibold"
                  >
                    Section {sec}
                    <button 
                      type="button" 
                      onClick={() => handleRemoveSectionChip(sec)} 
                      className="text-cyan-400 hover:text-cyan-200 focus:outline-none"
                    >
                      &times;
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-cyan-600/10"
          >
            <Plus className="w-4 h-4" /> Save Class & Sections
          </button>
        </form>

        <div className="max-h-[300px] overflow-y-auto pr-1 flex flex-col gap-3">
          {classes.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">No classes created yet.</p>
          ) : (
            classes.map((cls) => (
              <div key={cls.id} className="glass-card p-4 rounded-xl flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <h4 className="text-sm font-semibold text-white">{cls.name}</h4>
                  <button
                    onClick={() => handleDeleteClass(cls.id)}
                    className="p-1 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                    title="Remove Class"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {cls.sections.map((sec) => (
                    <span 
                      key={sec.id}
                      className="group flex items-center gap-1 px-2.5 py-1 bg-white/5 border border-white/5 text-gray-300 rounded-lg text-xs hover:border-rose-500/20 hover:text-rose-300 transition-colors"
                    >
                      {cls.name} - {sec.name}
                      <button
                        onClick={() => handleDeleteSection(sec.id)}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-rose-400 transition-opacity pl-1 font-bold"
                        title="Delete Section"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 4. TIME SLOT CREATOR */}
      <div className="glass p-6 rounded-2xl flex flex-col gap-6">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Time Slot Creator</h2>
            <p className="text-xs text-gray-400">Configure periods and break times</p>
          </div>
        </div>

        <form onSubmit={handleAddTimeSlot} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-400 font-medium">Start Time</label>
              <input
                type="time"
                value={timeSlotForm.start_time}
                onChange={(e) => setTimeSlotForm({ ...timeSlotForm, start_time: e.target.value })}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-400 font-medium">End Time</label>
              <input
                type="time"
                value={timeSlotForm.end_time}
                onChange={(e) => setTimeSlotForm({ ...timeSlotForm, end_time: e.target.value })}
                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">Lunch Break / Rest Period</p>
                <p className="text-[10px] text-gray-400">Spans all days and locks out course drag-and-drop</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={timeSlotForm.is_break}
                onChange={(e) => setTimeSlotForm({ ...timeSlotForm, is_break: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-300 after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500 peer-checked:after:bg-white"></div>
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-600/10"
          >
            <Plus className="w-4 h-4" /> Add Time Slot
          </button>
        </form>

        <div className="max-h-[300px] overflow-y-auto pr-1 flex flex-col gap-2">
          {timeSlots.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">No time slots added yet.</p>
          ) : (
            timeSlots.map((ts) => (
              <div 
                key={ts.id} 
                className={`glass-card flex items-center justify-between p-3 rounded-xl border-l-4 ${
                  ts.is_break === 1 ? 'border-l-amber-500 bg-amber-500/5' : 'border-l-indigo-500'
                }`}
              >
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    {ts.start_time} - {ts.end_time}
                  </h4>
                  <p className="text-xs text-gray-400">
                    {ts.is_break === 1 ? 'Lunch Break / Rest Period' : 'Academic Class Period'}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteTimeSlot(ts.id)}
                  className="p-2 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                  title="Remove Time Slot"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
