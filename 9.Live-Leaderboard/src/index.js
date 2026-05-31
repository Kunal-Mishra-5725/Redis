import Redis from 'ioredis'
import express from 'express'

const app=express()
app.use(express.json())

const redis= new Redis(process.env.REDIS_URL || 'redis://localhost:6379')

//Endpoint to increment score of player
app.post('/post/:id/view', async (req,res) => {
    const playerID = req.params.id
    const score=await redis.incr(`player:${playerID}:score`)
    res.json({score: score, player: playerID})
})

//Endpoint to add points to a user score
app.post('/leaderboard/score', async (req,res) => {
    const { playerID, points } = req.body
    const score = await redis.zincrby("leaderboard", points, playerID)
    res.json({score: score, player: playerID})
})

//Endpoint to get top 10 players from the leaderboard
app.get('/leaderboard/top', async (req,res) => {
    const topplayer=await redis.zrevrange("leaderboard",0,9,"WITHSCORES")
    res.json(topplayer)
})

//Endpoint to get the rank of a player
app.get('/leaderboard/:id/rank', async (req,res) => {
    const playerID = req.params.id
    const rank = await redis.zrevrank("leaderboard", playerID)
    if (rank!==null){
        res.json({player: playerID, rank: rank + 1})
    }
    else{
        res.status(404).json({error: "Player not found"})
    }
})

app.listen(3000,()=>{
    console.log('Server is running on port http://localhost:3000');
})