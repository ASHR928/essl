// Simple script to test the usertype API
const fs = require('fs');
const http = require('http');

const options = {
  hostname: 'localhost',
  port: 4000,
  path: '/api/usertypes/usertypes',
  method: 'GET'
};

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response data:');
    try {
      const parsedData = JSON.parse(data);
      console.log(JSON.stringify(parsedData, null, 2));
      
      // Save the response to a file for easier inspection
      fs.writeFileSync('api-response.json', JSON.stringify(parsedData, null, 2));
      console.log('Response saved to api-response.json');
    } catch (e) {
      console.log('Raw data (could not parse as JSON):');
      console.log(data);
      
      // Save the raw response to a file
      fs.writeFileSync('api-response.txt', data);
      console.log('Raw response saved to api-response.txt');
    }
  });
});

req.on('error', (e) => {
  console.error(`Problem with request: ${e.message}`);
});

req.end();
