import React, { useState, useEffect } from 'react';

const API_URL = 'http://localhost/samok/api.php';

function App() {
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [newSubject, setNewSubject] = useState({ name: '', code: '' });
  const [newStudent, setNewStudent] = useState({ name: '', email: '', subject_id: '' });
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('all'); // 'all' or 'daily'
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState('');

  useEffect(() => {
    fetchSubjects();
    fetchStudents();
    fetchAttendance();
  }, []);

  const showNotification = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(''), 3000);
  };

  const fetchSubjects = async () => {
    try {
      const response = await fetch(`${API_URL}?action=subjects`);
      const data = await response.json();
      setSubjects(data);
    } catch (error) {
      console.error('Error fetching subjects:', error);
    }
  };

  const fetchStudents = async (subjectId = '') => {
    try {
      const url = subjectId ? `${API_URL}?action=students&subject_id=${subjectId}` : `${API_URL}?action=students`;
      const response = await fetch(url);
      const data = await response.json();
      setStudents(data);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const fetchAttendance = async (date = '', subjectId = '', search = '') => {
    try {
      let url = API_URL;
      const params = new URLSearchParams();
      
      if (date && subjectId) {
        params.append('date', date);
        params.append('subject_id', subjectId);
      }
      if (search) {
        params.append('search', search);
      }
      
      if (params.toString()) {
        url += '?' + params.toString();
      }
      
      const response = await fetch(url);
      const data = await response.json();
      setAttendance(data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    }
  };

  const addSubject = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'subject', ...newSubject })
      });
      const result = await response.json();
      if (result.success) {
        setNewSubject({ name: '', code: '' });
        fetchSubjects();
        showNotification('📚 Subject added successfully!');
      }
    } catch (error) {
      console.error('Error adding subject:', error);
    }
    setLoading(false);
  };

  const addStudent = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'student', ...newStudent })
      });
      const result = await response.json();
      if (result.success) {
        setNewStudent({ name: '', email: '', subject_id: '' });
        fetchStudents();
        showNotification('✅ Student added successfully!');
      }
    } catch (error) {
      console.error('Error adding student:', error);
    }
    setLoading(false);
  };

  const markAttendance = async (studentId, status) => {
    console.log('Marking attendance:', studentId, status, selectedDate);
    try {
      const requestData = {
        student_id: parseInt(studentId),
        date: selectedDate,
        status: status
      };
      console.log('Request data:', requestData);
      
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(requestData)
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('API Response:', result);
      
      if (result.success) {
        const student = students.find(s => s.id == studentId);
        let subjectToUse = selectedSubject || (student ? student.subject_id : null);
        
        if (subjectToUse) {
          setSelectedSubject(subjectToUse);
          setViewMode('daily');
          fetchAttendance(selectedDate, subjectToUse, searchTerm);
        } else {
          fetchAttendance('', '', searchTerm);
        }
        showNotification(`✅ Marked as ${status}!`);
      } else {
        showNotification(`❌ ${result.error || 'Error marking attendance'}`);
      }
    } catch (error) {
      console.error('Network error details:', error);
      showNotification(`❌ Network error: ${error.message}`);
    }
  };

  const updateAttendance = async (id, status) => {
    try {
      const response = await fetch(API_URL, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      const result = await response.json();
      if (result.success) {
        // Refresh attendance based on current view mode
        if (viewMode === 'daily' && selectedSubject) {
          fetchAttendance(selectedDate, selectedSubject, searchTerm);
        } else {
          fetchAttendance('', '', searchTerm);
        }
        showNotification('✅ Attendance updated!');
      }
    } catch (error) {
      console.error('Error updating attendance:', error);
    }
  };

  const deleteAttendance = async (id) => {
    if (window.confirm('Delete this attendance record?')) {
      try {
        const response = await fetch(`${API_URL}?id=${id}`, {
          method: 'DELETE'
        });
        const result = await response.json();
        if (result.success) {
          // Refresh attendance based on current view mode
          if (viewMode === 'daily' && selectedSubject) {
            fetchAttendance(selectedDate, selectedSubject, searchTerm);
          } else {
            fetchAttendance('', '', searchTerm);
          }
          showNotification('🗑️ Record deleted!');
        }
      } catch (error) {
        console.error('Error deleting attendance:', error);
      }
    }
  };

  const viewDailyAttendance = () => {
    if (selectedSubject) {
      setViewMode('daily');
      fetchAttendance(selectedDate, selectedSubject, searchTerm);
      showNotification('📅 Viewing daily attendance!');
    } else {
      showNotification('⚠️ Please select a subject first!');
    }
  };

  const viewAllRecords = () => {
    setViewMode('all');
    fetchAttendance('', '', searchTerm);
    showNotification('📊 Viewing all records!');
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    if (viewMode === 'daily' && selectedSubject) {
      fetchAttendance(selectedDate, selectedSubject, term);
    } else {
      fetchAttendance('', '', term);
    }
  };

  const deleteStudent = async (id) => {
    if (window.confirm('Delete this student?')) {
      try {
        const response = await fetch(`${API_URL}?id=${id}&type=student`, {
          method: 'DELETE'
        });
        const result = await response.json();
        if (result.success) {
          fetchStudents();
          showNotification('🗑️ Student deleted!');
        }
      } catch (error) {
        console.error('Error deleting student:', error);
      }
    }
  };

  const editStudent = (id) => {
    const student = students.find(s => s.id === id);
    if (student) {
      setNewStudent({
        name: student.name,
        email: student.email,
        subject_id: student.subject_id
      });
      showNotification('✏️ Student loaded for editing!');
    }
  };

  const fetchReports = async (date, subjectId) => {
    if (!date || !subjectId) return;
    try {
      const response = await fetch(`${API_URL}?action=reports&date=${date}&subject_id=${subjectId}`);
      const data = await response.json();
      setReports(data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const generateReport = () => {
    if (selectedSubject && selectedDate) {
      fetchReports(selectedDate, selectedSubject);
      showNotification('📊 Report generated!');
    } else {
      showNotification('⚠️ Please select subject and date first!');
    }
  };

  const handleSubjectFilter = (subjectId) => {
    setSelectedSubject(subjectId);
    fetchStudents(subjectId);
  };

  const filteredStudents = selectedSubject ? 
    students.filter(student => student.subject_id == selectedSubject) : 
    students;

  const styles = {
    container: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '20px',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      minHeight: '100vh'
    },
    header: {
      textAlign: 'center',
      color: 'white',
      marginBottom: '40px',
      fontSize: '2.5rem',
      fontWeight: '700',
      textShadow: '0 2px 4px rgba(0,0,0,0.3)'
    },
    card: {
      background: 'white',
      borderRadius: '16px',
      padding: '30px',
      marginBottom: '30px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease'
    },
    sectionTitle: {
      fontSize: '1.5rem',
      fontWeight: '600',
      color: '#2d3748',
      marginBottom: '20px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px'
    },
    form: {
      display: 'flex',
      gap: '15px',
      marginBottom: '20px',
      flexWrap: 'wrap'
    },
    input: {
      padding: '12px 16px',
      border: '2px solid #e2e8f0',
      borderRadius: '8px',
      fontSize: '14px',
      transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
      outline: 'none',
      flex: '1',
      minWidth: '200px'
    },
    select: {
      padding: '12px 16px',
      border: '2px solid #e2e8f0',
      borderRadius: '8px',
      fontSize: '14px',
      background: 'white',
      cursor: 'pointer',
      flex: '1',
      minWidth: '200px'
    },
    button: {
      padding: '12px 24px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
      transition: 'all 0.3s ease',
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    filterButtons: {
      display: 'flex',
      gap: '10px',
      marginBottom: '20px',
      flexWrap: 'wrap'
    },
    filterBtn: {
      padding: '8px 16px',
      background: '#f7fafc',
      border: '2px solid #e2e8f0',
      borderRadius: '20px',
      cursor: 'pointer',
      fontSize: '12px',
      fontWeight: '600',
      transition: 'all 0.2s ease'
    },
    activeFilter: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      borderColor: '#667eea'
    },
    table: {
      width: '100%',
      borderCollapse: 'separate',
      borderSpacing: '0',
      borderRadius: '12px',
      overflow: 'hidden',
      boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
    },
    th: {
      padding: '16px',
      background: 'linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%)',
      color: '#2d3748',
      fontWeight: '600',
      textAlign: 'left',
      fontSize: '14px',
      borderBottom: '2px solid #e2e8f0'
    },
    td: {
      padding: '16px',
      borderBottom: '1px solid #f1f5f9',
      backgroundColor: 'white',
      transition: 'background-color 0.2s ease'
    },
    presentBtn: {
      padding: '8px 16px',
      background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      marginRight: '8px',
      fontSize: '12px',
      fontWeight: '600',
      transition: 'all 0.2s ease'
    },
    absentBtn: {
      padding: '8px 16px',
      background: 'linear-gradient(135deg, #f56565 0%, #e53e3e 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      marginRight: '8px',
      fontSize: '12px',
      fontWeight: '600',
      transition: 'all 0.2s ease'
    },
    lateBtn: {
      padding: '8px 16px',
      background: 'linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      marginRight: '8px',
      fontSize: '12px',
      fontWeight: '600',
      transition: 'all 0.2s ease'
    },
    toggleBtn: {
      padding: '8px 16px',
      background: 'linear-gradient(135deg, #4299e1 0%, #3182ce 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      marginRight: '8px',
      fontSize: '12px',
      fontWeight: '600',
      transition: 'all 0.2s ease'
    },
    deleteBtn: {
      padding: '8px 16px',
      background: 'linear-gradient(135deg, #a0aec0 0%, #718096 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: '12px',
      fontWeight: '600',
      transition: 'all 0.2s ease'
    },
    statusBadge: {
      padding: '6px 12px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.5px'
    },
    presentBadge: {
      backgroundColor: '#c6f6d5',
      color: '#22543d'
    },
    absentBadge: {
      backgroundColor: '#fed7d7',
      color: '#742a2a'
    },
    lateBadge: {
      backgroundColor: '#feebc8',
      color: '#7b341e'
    },
    subjectBadge: {
      padding: '4px 8px',
      backgroundColor: '#e6fffa',
      color: '#234e52',
      borderRadius: '12px',
      fontSize: '11px',
      fontWeight: '600'
    },
    notification: {
      position: 'fixed',
      top: '20px',
      right: '20px',
      background: 'white',
      padding: '16px 24px',
      borderRadius: '8px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
      zIndex: 1000,
      animation: 'slideIn 0.3s ease',
      fontSize: '14px',
      fontWeight: '600'
    },
    emptyState: {
      textAlign: 'center',
      padding: '40px',
      color: '#a0aec0',
      fontSize: '16px'
    },
    searchInput: {
      padding: '12px 16px',
      border: '2px solid #e2e8f0',
      borderRadius: '8px',
      fontSize: '14px',
      background: 'white',
      width: '300px',
      marginBottom: '20px'
    },
    viewButtons: {
      display: 'flex',
      gap: '10px',
      marginBottom: '20px'
    },
    viewBtn: {
      padding: '10px 20px',
      border: '2px solid #e2e8f0',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
      transition: 'all 0.2s ease',
      background: 'white'
    },
    activeViewBtn: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      borderColor: '#667eea'
    },
    notMarkedBadge: {
      backgroundColor: '#fef5e7',
      color: '#744210'
    },
    reportCard: {
      display: 'flex',
      gap: '20px',
      marginBottom: '20px'
    },
    statBox: {
      flex: '1',
      padding: '20px',
      borderRadius: '12px',
      textAlign: 'center',
      color: 'white',
      fontWeight: '600'
    },
    presentStat: {
      background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)'
    },
    lateStat: {
      background: 'linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)'
    },
    absentStat: {
      background: 'linear-gradient(135deg, #f56565 0%, #e53e3e 100%)'
    },
    notMarkedStat: {
      background: 'linear-gradient(135deg, #ecc94b 0%, #d69e2e 100%)'
    }
  };

  return (
    <div style={styles.container}>
      <style>
        {`
          @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
          .card:hover { transform: translateY(-5px); box-shadow: 0 20px 40px rgba(0,0,0,0.15); }
          .btn:hover { transform: translateY(-2px); }
          .table-row:hover { background-color: #f8fafc !important; }
        `}
      </style>
      
      {notification && (
        <div style={styles.notification}>
          {notification}
        </div>
      )}
      
      <h1 style={styles.header}>🎓 Student Attendance System</h1>
      
      <div className="card" style={styles.card}>
        <h2 style={styles.sectionTitle}>📚 Add New Subject</h2>
        <form onSubmit={addSubject} style={styles.form}>
          <input
            type="text"
            placeholder="Subject Name (e.g., Mathematics)"
            value={newSubject.name}
            onChange={(e) => setNewSubject({...newSubject, name: e.target.value})}
            required
            style={styles.input}
          />
          <input
            type="text"
            placeholder="Subject Code (e.g., MATH101)"
            value={newSubject.code}
            onChange={(e) => setNewSubject({...newSubject, code: e.target.value})}
            required
            style={styles.input}
          />
          <button type="submit" className="btn" style={styles.button} disabled={loading}>
            {loading ? '⏳' : '➕'} {loading ? 'Adding...' : 'Add Subject'}
          </button>
        </form>
      </div>

      <div className="card" style={styles.card}>
        <h2 style={styles.sectionTitle}>👤 Add New Student</h2>
        <form onSubmit={addStudent} style={styles.form}>
          <input
            type="text"
            placeholder="Enter student name"
            value={newStudent.name}
            onChange={(e) => setNewStudent({...newStudent, name: e.target.value})}
            required
            style={styles.input}
          />
          <input
            type="email"
            placeholder="Enter email address"
            value={newStudent.email}
            onChange={(e) => setNewStudent({...newStudent, email: e.target.value})}
            required
            style={styles.input}
          />
          <select
            value={newStudent.subject_id}
            onChange={(e) => setNewStudent({...newStudent, subject_id: e.target.value})}
            required
            style={styles.select}
          >
            <option value="">Select Subject</option>
            {subjects.map(subject => (
              <option key={subject.id} value={subject.id}>
                {subject.name} ({subject.code})
              </option>
            ))}
          </select>
          <button type="submit" className="btn" style={styles.button} disabled={loading}>
            {loading ? '⏳' : '➕'} {loading ? 'Adding...' : 'Add Student'}
          </button>
        </form>
      </div>

      <div className="card" style={styles.card}>
        <h2 style={styles.sectionTitle}>📅 Mark Attendance</h2>
        <div style={styles.form}>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={styles.input}
          />
        </div>
        
        <div style={styles.filterButtons}>
          <button 
            onClick={() => handleSubjectFilter('')}
            style={{...styles.filterBtn, ...(selectedSubject === '' ? styles.activeFilter : {})}}
          >
            All Subjects
          </button>
          {subjects.map(subject => (
            <button 
              key={subject.id}
              onClick={() => handleSubjectFilter(subject.id)}
              style={{...styles.filterBtn, ...(selectedSubject == subject.id ? styles.activeFilter : {})}}
            >
              {subject.name}
            </button>
          ))}
        </div>
        
        {filteredStudents.length === 0 ? (
          <div style={styles.emptyState}>
            📝 No students found. Add some students first!
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Student Name</th>
                <th style={styles.th}>Email</th>
                <th style={styles.th}>Subject</th>
                <th style={styles.th}>Mark Attendance</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(student => (
                <tr key={student.id} className="table-row">
                  <td style={styles.td}>{student.name}</td>
                  <td style={styles.td}>{student.email}</td>
                  <td style={styles.td}>
                    <span style={styles.subjectBadge}>
                      {student.subject_name} ({student.subject_code})
                    </span>
                  </td>
                  <td style={styles.td}>
                    <button 
                      onClick={() => markAttendance(student.id, 'present')}
                      className="btn"
                      style={styles.presentBtn}
                    >
                      ✅ Present
                    </button>
                    <button 
                      onClick={() => markAttendance(student.id, 'late')}
                      className="btn"
                      style={styles.lateBtn}
                    >
                      ⏰ Late
                    </button>
                    <button 
                      onClick={() => markAttendance(student.id, 'absent')}
                      className="btn"
                      style={styles.absentBtn}
                    >
                      ❌ Absent
                    </button>
                  </td>
                  <td style={styles.td}>
                    <button 
                      onClick={() => editStudent(student.id)}
                      className="btn"
                      style={styles.toggleBtn}
                    >
                      ✏️ Edit
                    </button>
                    <button 
                      onClick={() => deleteStudent(student.id)}
                      className="btn"
                      style={styles.deleteBtn}
                    >
                      🗑️ Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card" style={styles.card}>
        <h2 style={styles.sectionTitle}>📊 Attendance Records</h2>
        
        <div style={styles.viewButtons}>
          <button 
            onClick={viewAllRecords}
            style={{...styles.viewBtn, ...(viewMode === 'all' ? styles.activeViewBtn : {})}}
          >
            📋 All Records
          </button>
          <button 
            onClick={viewDailyAttendance}
            style={{...styles.viewBtn, ...(viewMode === 'daily' ? styles.activeViewBtn : {})}}
          >
            📅 Daily View
          </button>
        </div>
        
        <input
          type="text"
          placeholder="🔍 Search student name..."
          value={searchTerm}
          onChange={(e) => handleSearch(e.target.value)}
          style={styles.searchInput}
        />
        
        {viewMode === 'daily' && (
          <div style={{marginBottom: '20px', padding: '15px', backgroundColor: '#f0f9ff', borderRadius: '8px'}}>
            <strong>📅 Viewing: {selectedDate}</strong> | 
            <strong>📚 Subject: {subjects.find(s => s.id == selectedSubject)?.name || 'All'}</strong>
          </div>
        )}
        
        {attendance.length === 0 ? (
          <div style={styles.emptyState}>
            📝 No records found. {viewMode === 'daily' ? 'Select subject and view daily attendance!' : 'Start marking attendance!'}
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Student</th>
                <th style={styles.th}>Subject</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((record, index) => (
                <tr key={record.attendance_id || `${record.student_id}-${record.date}-${index}`} className="table-row">
                  <td style={styles.td}>{record.date}</td>
                  <td style={styles.td}>{record.name}</td>
                  <td style={styles.td}>
                    <span style={styles.subjectBadge}>
                      {record.subject_name} ({record.subject_code})
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span style={{
                      ...styles.statusBadge,
                      ...(record.status === 'present' ? styles.presentBadge : 
                          record.status === 'absent' ? styles.absentBadge : 
                          record.status === 'late' ? styles.lateBadge : styles.notMarkedBadge)
                    }}>
                      {record.status === 'present' ? '✅ Present' : 
                       record.status === 'absent' ? '❌ Absent' : 
                       record.status === 'late' ? '⏰ Late' : '⏳ Not Marked'}
                    </span>
                  </td>
                  <td style={styles.td}>
                    {record.status === 'not_marked' ? (
                      <>
                        <button 
                          onClick={() => markAttendance(record.student_id, 'present')}
                          className="btn"
                          style={styles.presentBtn}
                        >
                          ✅ Present
                        </button>
                        <button 
                          onClick={() => markAttendance(record.student_id, 'late')}
                          className="btn"
                          style={styles.lateBtn}
                        >
                          ⏰ Late
                        </button>
                        <button 
                          onClick={() => markAttendance(record.student_id, 'absent')}
                          className="btn"
                          style={styles.absentBtn}
                        >
                          ❌ Absent
                        </button>
                      </>
                    ) : (
                      <>
                        <button 
                          onClick={() => updateAttendance(record.attendance_id, 
                            record.status === 'present' ? 'late' : 
                            record.status === 'late' ? 'absent' : 'present')}
                          className="btn"
                          style={styles.toggleBtn}
                        >
                          🔄 Toggle
                        </button>
                        <button 
                          onClick={() => deleteAttendance(record.attendance_id)}
                          className="btn"
                          style={styles.deleteBtn}
                        >
                          🗑️ Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default App;