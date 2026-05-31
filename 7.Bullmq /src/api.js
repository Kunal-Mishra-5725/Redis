import express from 'express'
import { emailQueue } from './queue.js';


const app = express();

app.use(express.json());


app.post('/welcome-email',async (req,res) => {
    const job = emailQueue.add(
        'welcome-email', //job name
        {
            to: req.body.to,
            name: req.body.name || Learner,
        },
        {
            attempts: 3, //number of times to retry the job if it fails
            backoff: {
                exponential: true, //exponential backoff strategy
                delay: 1000, //initial delay of 5 seconds before retrying
            }
        }
    );
    // Logic to add job to queue
    res.status(200).json({message: 'Email job added to queue'});
});



app.listen(3000, () => {
    console.log('Server is running on port http://localhost:3000');
})