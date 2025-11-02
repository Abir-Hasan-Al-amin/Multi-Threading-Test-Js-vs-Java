
function setHeaders(requestParams, context, ee, next) {
  requestParams.headers = {
    ...(requestParams.headers || {}),
    "x-request-id": `req-${Date.now()}-${Math.random().toString().slice(2, 6)}`,
  };
  return next();
}
module.exports = { setHeaders };
