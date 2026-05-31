import {Queue} from 'bullmq';

const connection={
    host:'localhost',
    port:6379
}

// we can create multiple queues with the same connection/diff connection
//const myQueue = new Queue('my-queue', {connection});
//const myQueue2 = new Queue('my-queue2', {connection});
//const myQueue3 = new Queue('my-queue3', {connection});

const emailQueue = new Queue('email', {connection});

module.exports={
    emailQueue,connection
}