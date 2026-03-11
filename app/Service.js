import axios from "axios";

const REGISTER_API = "https://sw1hvqcc-5000.inc1.devtunnels.ms/api/auth/register";

export const RegisterUser = (data) => {
  console.log("RegisterUser → POST", REGISTER_API, data);
  return axios.post(REGISTER_API, data);
};