import https from 'https';

export const handler = async function (event, context) {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  try {
    const body = JSON.parse(event.body);
    // ถ้าตั้งค่า LINE_CHANNEL_TOKEN / LINE_TARGET_ID ไว้ใน Netlify จะใช้ค่านั้นก่อนเสมอ
    // (ค่าจากหน้าเว็บจะถูกใช้เฉพาะเมื่อไม่ได้ตั้งไว้)
    const channelToken = process.env.LINE_CHANNEL_TOKEN || body.channelToken;
    const targetId = process.env.LINE_TARGET_ID || body.targetId;
    const { message } = body;

    if (!channelToken || !targetId || !message) {
      return {
        statusCode: 400,
        body: JSON.stringify({ success: false, error: 'Missing token, targetId, or message' }),
      };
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

    // We must wrap https.request in a Promise for Netlify Functions
    const lineResponse = await new Promise((resolve, reject) => {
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

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            data: data
          });
        });
      });

      req.on('error', (e) => {
        reject(e);
      });

      req.write(postData);
      req.end();
    });

    return {
      statusCode: lineResponse.statusCode,
      body: lineResponse.data,
      headers: {
        'Content-Type': 'application/json'
      }
    };

  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ success: false, error: error.message }),
    };
  }
};
