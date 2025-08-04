import dotenv from 'dotenv';
dotenv.config();
import express, { json, urlencoded } from 'express';
import cors from 'cors';

import { startAttendanceLoop, stopAttendanceLoop, isRunning } from './attendance.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
    origin : process.env.CLIENT_URL,
    credentials : true
}));
app.use(json());
app.use(urlencoded({ extended : true }));

app.get('/', (req, res) => {
  res.sendStatus(200); // Respond with a 200 OK status
  console.log('Received self-ping'); // Optional: Log the ping
});

app.get('/start', async (req, res) => {
    try {
        if(!isRunning()) {
            startAttendanceLoop();
            return res.status(200).json({ message : 'Attendance Bot Running' });
        } else {
            return res.status(200).json({ message : 'Bot is Already Running' });
        }
    } catch (err) {
        return res.status(500).json({ message : 'Internal Server Error' });
    }
});

app.get('/stop', async (req, res) => {
    try {
        if(isRunning()) {
            stopAttendanceLoop();
            return res.status(200).json({ message : 'Attendance Bot Stopped' });
          } else {
            return res.status(200).json({ message : 'Bot is Not Running' });
        }
    } catch (err) {
        return res.status(500).json({ message : 'Internal Server Error' });
    }
});
app.get('/status', async (req, res) => {
    try {
        return res.status(200).json({ running: isRunning() });
    } catch (err) {
        return res.status(500).json({ message: 'Internal Server Error' });
    }
});
app.listen(PORT, () => {
    console.log(`Server is running on Port: ${PORT}`);
});
