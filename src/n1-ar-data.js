"use strict";

const { getArPayload } = require("./ar-data");
const { AR_TARGET_ORDERS } = require("./ar-targets");

const N1_TARGET_ORDER = AR_TARGET_ORDERS.N1;

function getN1ArPayload() {
  return getArPayload("N1");
}

module.exports = { N1_TARGET_ORDER, getN1ArPayload };
