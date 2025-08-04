// attendance.js
import axios from 'axios';
import dayjs from 'dayjs';
import dotenv from 'dotenv';
dotenv.config();

const BASE_URL = 'https://student.bennetterp.camu.in';
let sessionId = null;
let loopInterval = null;
let pingInterval = null;
let markedAttendanceIds = new Set();

let isBotRunning = false;

//Rotating User Agents

const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/112.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/14.0 Safari/605.1.15',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/91.0.4472.114 Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
  ];

function getRandomUserAgent() {
    return userAgents[Math.floor(Math.random() * userAgents.length)];
}

async function getSession(email, password) {
  try {
    const res = await axios.post(`${BASE_URL}/login/validate`, {
      dtype: 'M',
      Email: email,
      pwd: password
    }, { withCredentials: true,
        headers : {
            'User-Agent' : getRandomUserAgent()
        }
     });

    const cookies = res.headers['set-cookie'];
    const sidCookie = cookies.find(c => c.startsWith('connect.sid'));
    const sid = sidCookie?.split(';')[0].split('=')[1];

    if (res.data.output?.data?.logindetails && sid) {
      console.log(`[AUTH] Login successful. SID: ${sid.slice(0,10)}...`);
      return sid;
    }
    console.log('[AUTH] Login failed');
  } catch (err) {
    console.error('[AUTH ERROR]', err.message);
  }
  return null;
}

async function fetchTimetable(sid, studentId) {
  const date = dayjs().format('YYYY-MM-DD');

  const headers = {
    Cookie: `connect.sid=${sid}`,
    'Content-Type': 'application/json',
    'User-Agent': getRandomUserAgent(),
  };

  const body = {
    "PrName": "Undergraduate",
    "SemID": "6674080baa6e1fcb4aedb235",
    "SemName": "Semester - 5",
    "AcYrNm": "2025-2026",
    "AcyrToDt": "2026-06-30",
    "AcyrFrDt": "2025-07-01",
    "DeptCode": "SCSET",
    "DepName": "School of Computer Science Engineering & Technology",
    "CrCode": "B.Tech.(CSE)",
    "CrName": "Bachelor of Technology (Computer Science and Engineering)",
    "InName": "Bennett University",
    "CmProgID": "68862c412fda3dbda69269e5",
    "_id": "68861aa7c9ef10bda634e21e",
    "stustatus": "Progressed",
    "progstdt": "2025-07-27T13:40:17.279Z",
    "StuID": studentId,
    "semRstd": "6674080baa6e1fcb4aedb235",
    "AcYr": "669291a9e22fa158b82ea968",
    "DeptID": "666471d086b084b1cb33e4dc",
    "CrID": "666473aae88943d812522d92",
    "PrID": "6664712a86b084b1cb33e4b2",
    "InId": "663474b11dd0e9412a1f793f",
    "OID": "663474b11dd0e9412a1f793f",
    "StFl": "A",
    "MoAt": "2025-07-27T13:40:17.282Z",
    "CrAt": "2025-07-27T13:40:17.282Z",
    "isFE": true,
    "BP": "N",
    "lang_code": "663474b11dd0e9412a1f793f",
    "studStsNm": "Active",
    "studSts": "A",
    "FNa": "DEVANSHI",
    "LNa": "PANDEY",
    "AplnNum": "E23CSEU2222",
    "CnEmail": process.env.EMAIL,
    "enableV2": true,
    "start": date,
    "end": date,
    "schdlTyp": "slctdSchdl",
    "isShowCancelledPeriod": true,
    "isFromTt": true
  };

  try {
    const res = await axios.post(`${BASE_URL}/api/Timetable/get`, body, { headers });
    return res.data.output?.data || [];
  } catch (err) {
    console.error('[TIMETABLE ERROR]', err.message);
    return [];
  }
}

async function markAttendance(sid, attendanceId, studentId) {
  const headers = {
    Cookie: `connect.sid=${sid}`,
    'Content-Type': 'application/json',
    'User-Agent': getRandomUserAgent(),
  };

  const payload = {
    attendanceId,
    isMeetingStarted: true,
    StuID: studentId,
    offQrCdEnbld: true
  };

  try {
    const res = await axios.post(`${BASE_URL}/api/Attendance/record-online-attendance`, payload, { headers });
    const code = res.data.output?.data?.code;
    if(code === 'SUCCESS') return 'SUCCESS';
    else if(code === 'ATTENDANCE_ALREADY_RECORDED') return 'ALREADY_RECORDED';
    else return 'FAILED';
  } catch (err) {
    console.error('[ATTENDANCE ERROR]', err.message);
    return 'FAILED';
  }
}

async function attendanceCheck() {
    const studentId = process.env.STUDENT_ID;
    const now = dayjs().format('HH:mm:ss');
    console.log(`[${now}] Checking for open attendance sessions...`);

    const timetable = await fetchTimetable(sessionId, studentId);
    for (const day of timetable) {
      for (const period of day.Periods || []) {
        const attendanceId = period.attendanceId;
        if (attendanceId && !markedAttendanceIds.has(attendanceId)) {
          const marked = await markAttendance(sessionId, attendanceId, studentId);
          if (marked === 'SUCCESS') {
            markedAttendanceIds.add(attendanceId);
            console.log(`[MARKED] Attendance successfully marked for:
              Subject: ${period.SubNa}
              Faculty: ${period.StaffNm}
              Time: ${period.FrTime}`);
          } else if(marked === 'ALREADY_RECORDED') {
            markedAttendanceIds.add(attendanceId);
            console.log(`[SKIPPED] Attendance already marked for:
              Subject: ${period.SubNa}
              Faculty: ${period.StaffNm}
              Time: ${period.FrTime}`);
          } else {
            console.log(`[FAILED] Failed to mark attendance or window closed for:
              Subject: ${period.SubNa}
              Faculty: ${period.StaffNm}
              Time: ${period.FrTime}`);
          }
        } else {
          console.log(`[INFO] Window not opened for:
            Subject: ${period.SubNa}
            Faculty: ${period.StaffNm}
            Time: ${period.FrTime}`);
        }
      }
    }
}

async function startAttendanceLoop() {
  const email = process.env.EMAIL;
  const password = process.env.PASSWORD;
  sessionId = await getSession(email, password);
  if (!sessionId) return;

  markedAttendanceIds = new Set();
  isBotRunning = true;
  startSelfPing();
  loopInterval = setInterval(attendanceCheck, 20000); // Check every 20 seconds
}

function stopAttendanceLoop() {
  clearInterval(loopInterval);
  loopInterval = null;
  isBotRunning = false;
  stopSelfPing();
  console.log('[STOPPED] Attendance bot stopped.');
}

function isRunning() {
  return isBotRunning;
}

function startSelfPing() {
  if (pingInterval) return;
  pingInterval = setInterval(() => {
      axios.get(`https://attendance-bot-es56.onrender.com`)
          .then(() => console.log('Self-ping success'))
          .catch((error) => console.log('Self-ping error:', error.message));
  }, 2 * 60 * 1000);
}

function stopSelfPing() {
  if (pingInterval) {
      clearInterval(pingInterval);
      pingInterval = null;
  }
}

export { startAttendanceLoop, stopAttendanceLoop, isRunning };
