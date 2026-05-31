import Redis from 'ioredis'

const subscriber = new Redis(process.env.REDIS_URL|| 'redis://localhost:6379')

// Subscribe to the 'news' channel to receive messages published to that channel
subscriber.subscribe('news', (err) => {
    if(err){
        console.error('Failed to subscribe: ',err);
        return;
    }
    console.log('Subscribed to news channel');
})

//Listen function to handle incoming messages on the channel
subscriber.on('message', (channel, message) => {
    console.log("Recieved message from channel", channel, ":", JSON.parse(message));
})