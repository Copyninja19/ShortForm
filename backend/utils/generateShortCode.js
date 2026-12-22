const crypto = require('crypto');

const characters = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

const generateShortCode = (length = 7) => {
    // Initialize an empty string
      let shortCode = ''
    // Loop length times
        for(let i=0;i< length;i++){
          const index = crypto.randomInt(0, characters.length);
          shortCode += characters[index];
        }

    // Return the short code
    return shortCode
};



module.exports = generateShortCode;