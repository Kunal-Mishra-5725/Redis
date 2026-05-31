import {Worker} from 'bullmq';
import {connection} from './queue.js';

const emailworker= new Worker(
    'email',    //queue whose data we want to select
    async (job) => {
        console.log('Processing email job...',job.id,job.data,job.name); //business logic to process the job
        await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulate async work
        console.log('Email job completed',job.id,job.data,job.name);
    },
    {connection}
)

//we can give the worker a name to identify it in the logs
worker.on('completed',(job) => {
    console.log('Job completed with result',job.id,job.returnvalue);
})

worker.on('failed',(job,err) => {
    console.log('Job failed with error',job.id,err);
})