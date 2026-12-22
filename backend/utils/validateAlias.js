const validateAlias = (alias)=>{
  if(typeof alias !== 'string'){
    return false;
  }
  return /^[a-zA-Z0-9_-]{3,30}$/.test(alias);

}
module.exports = validateAlias;
