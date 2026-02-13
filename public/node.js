const express = require('express');
const cors = require('cors');
const twilio = require('twilio');
require('dotenv').config();

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Twilio client
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;
const client = twilio(accountSid, authToken);

// OTP storage (in production, use a database)
const otpStore = new Map();

// Send OTP endpoint
app.post('/send-otp', async (req, res) => {
  try {
    const { phoneNumber, otp } = req.body;

    // Validate input
    if (!phoneNumber || !otp) {
      return res.status(400).json({ 
        success: false, 
        message: 'Phone number and OTP are required' 
      });
    }

    // Store OTP with expiration (5 minutes)
    otpStore.set(phoneNumber, {
      otp,
      expires: Date.now() + 5 * 60 * 1000 // 5 minutes
    });

    // Send SMS via Twilio
    const message = await client.messages.create({
      body: `Your Auto Care verification code is: ${otp}. This code will expire in 5 minutes.`,
      from: twilioPhone,
      to: phoneNumber
    });

    console.log(`OTP sent to ${phoneNumber}: ${otp}`);
    res.json({ success: true, message: 'OTP sent successfully' });
  } catch (error) {
    console.error('Error sending OTP:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send OTP. Please try again.' 
    });
  }
});

// Verify OTP endpoint (optional - you can verify on frontend if you prefer)
app.post('/verify-otp', (req, res) => {
  const { phoneNumber, otp } = req.body;

  const storedData = otpStore.get(phoneNumber);
  
  if (!storedData) {
    return res.json({ success: false, message: 'No OTP found for this number' });
  }

  if (Date.now() > storedData.expires) {
    otpStore.delete(phoneNumber);
    return res.json({ success: false, message: 'OTP has expired' });
  }

  if (storedData.otp === otp) {
    otpStore.delete(phoneNumber);
    return res.json({ success: true, message: 'OTP verified successfully' });
  } else {
    return res.json({ success: false, message: 'Invalid OTP' });
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});