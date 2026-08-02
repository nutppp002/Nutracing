const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;

const os = require('os');
const dataDir = path.join(os.homedir(), 'AppData', 'Local', 'MotoFix');
if (!fs.existsSync(dataDir)) {
  try { fs.mkdirSync(dataDir, { recursive: true }); } catch (e) {}
}
// Try to migrate old data if it exists in cwd
const oldDataFilePath = path.join(process.cwd(), 'motofix_data.json');
const dataFilePath = path.join(dataDir, 'motofix_data.json');

if (fs.existsSync(oldDataFilePath) && !fs.existsSync(dataFilePath)) {
  try { fs.copyFileSync(oldDataFilePath, dataFilePath); } catch (e) {}
}

// Helper to read data
function readData() {
  if (fs.existsSync(dataFilePath)) {
    try {
      return JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
    } catch (e) {
      console.error("Error reading data file:", e);
      return {};
    }
  }
  return {};
}

// Helper to write data
function writeData(data) {
  try {
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error("Error writing data file:", e);
    return false;
  }
}

// Middleware
app.use(express.json({ limit: '10mb' }));

// ----- API ENDPOINTS FOR DATA SYNC ----- //

// Get data for a specific key
app.get('/api/data/:key', (req, res) => {
  const db = readData();
  const value = db[req.params.key];
  if (value !== undefined) {
    res.json({ value });
  } else {
    res.json({}); // Not found, frontend will fallback to initialValue
  }
});

// Save data for a specific key
app.post('/api/data/:key', (req, res) => {
  const db = readData();
  db[req.params.key] = req.body.value;
  const success = writeData(db);
  if (success) {
    res.json({ success: true });
  } else {
    res.status(500).json({ success: false, error: "Failed to write data to disk" });
  }
});

// --------------------------------------- //

// LINE Messaging API Proxy Endpoint
const https = require('https');

app.post('/api/notify', (req, res) => {
  const { channelToken, targetId, message } = req.body;
  
  if (!channelToken || !targetId || !message) {
    return res.status(400).json({ success: false, error: "Missing token, targetId, or message" });
  }

  const postData = JSON.stringify({
    to: targetId,
    messages: [
      {
        type: "text",
        text: message
      }
    ]
  });

  const options = {
    hostname: 'api.line.me',
    port: 443,
    path: '/v2/bot/message/push',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${channelToken}`,
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const lineReq = https.request(options, (lineRes) => {
    let data = '';
    lineRes.on('data', chunk => { data += chunk; });
    lineRes.on('end', () => {
      try {
        const result = JSON.parse(data);
        res.status(lineRes.statusCode).json(result);
      } catch (e) {
        res.status(lineRes.statusCode).send(data);
      }
    });
  });

  lineReq.on('error', (e) => {
    res.status(500).json({ success: false, error: e.message });
  });

  lineReq.write(postData);
  lineReq.end();
});

// LINE Webhook Endpoint (For getting Group ID)
app.post('/api/webhook', (req, res) => {
  const events = req.body.events;
  if (events && events.length > 0) {
    events.forEach(event => {
      if (event.source) {
        if (event.source.type === 'group') {
          console.log('\n=========================================');
          console.log('📌 เจอแล้ว! Group ID ของคุณคือ:');
          console.log('\x1b[32m%s\x1b[0m', event.source.groupId); 
          console.log('=========================================\n');
        } else if (event.source.type === 'user') {
          console.log('\n=========================================');
          console.log('👤 User ID ของคุณคือ:');
          console.log('\x1b[36m%s\x1b[0m', event.source.userId); 
          console.log('=========================================\n');
        }
      }
    });
  }
  res.status(200).send('OK');
});

// Serve static files from the 'dist' directory
app.use(express.static(path.join(__dirname, 'dist')));

// Handle React Router
app.use((req, res) => {
  try {
    const html = fs.readFileSync(path.join(__dirname, 'dist', 'index.html'), 'utf8');
    res.send(html);
  } catch (err) {
    res.status(404).send('Not Found');
  }
});

// Start the server
app.listen(port, '0.0.0.0', () => {
  console.log(`====================================================`);
  console.log(`MotoFix Host System is running!`);
  console.log(`====================================================`);
  console.log(`Server is listening on port: ${port}`);
  console.log(`Local Access: http://localhost${port == 80 ? '' : ':' + port}`);
  console.log(`Network Access: Go to http://<THIS-MACHINE-IP>${port == 80 ? '' : ':' + port} from other devices`);
  console.log(`Data Storage: ${dataFilePath}`);
  console.log(`====================================================`);
});
