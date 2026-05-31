import express from "express"
import Redis from "ioredis"
import { Mongoose } from "mongoose"

const app = express()
const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379")

function otpkey(phone) {
  return `otp:${phone}`;
}

app.post('/otp', async (req,res) => {
  const phone  = req.body
  const otp= Math.floor(100000 + Math.random() * 900000).toString()
  await redis.set(otpkey(phone), otp, 'EX', 50)  //ex =expiry of otp 
  res.json({ otp })
})

//to verify otp
app.post('/otp/verify', async (req,res) => {
  const { phone, otp } = req.body
  const savedOtp = await redis.get(otpkey(phone))
  if (savedOtp === otp) {
    await redis.del(otpkey(phone))
    res.json({ message: 'OTP verified' })
  } else {
    res.status(400).json({ message: 'Invalid OTP' })
  }
})

//to get ttl of otp
app.get('/otp/phone/ttl', async (req,res) => {
  const ttl = await redis.ttl(otpkey(req.params.phone))
  res.json({ ttl })
})


app.listen(3000, () => {
  console.log('Server is running on port 3000')
})