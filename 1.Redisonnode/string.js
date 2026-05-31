import Client from './client.js';

async function init(){
    //await Client.set('msg:6', 'Hello World');
    const res1=await Client.get('msg:6');  //to get the value of the key 'msg:6' from Redis
    //const res2=await Client.get('user:3');  //to get the value of the key 'user:3' from Redis
    //console.log("Result ->", res2);
    //console.log("Result ->", res1);
    await Client.expire('msg:6', 10);  //to set an expiration time of 10 seconds for the key 'msg:6'
    
}

init();