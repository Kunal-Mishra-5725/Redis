import express from 'express'
import Redis from 'ioredis'

const app=express()

app.use(express.json())


//create a publisher instance of Redis to publish messages to the channel
const publisher = new Redis(process.env.REDIS_URL|| 'redis://localhost:6379')

//Endpoint to publish messages to the 'news' channel

app.post('/notification',(req,res) => {
    const payload = {
        title: req.body.title || "Default Title",
        createdAt: new Date().toISOString()
    }
    const result = publisher.publish('news', JSON.stringify(payload)) //publish the message to the 'news' channel
    res.json({message: 'Notification sennt to subscribers', payload, result})
})

app.listen(3000,()=>{
    console.log('Server is running on port http://localhost:3000');
})