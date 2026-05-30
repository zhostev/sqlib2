// utils/api.js
import axios from 'axios';

// Set up a base URL for Axios if you have a common part for all endpoints.
// This should point to your Flask backend server.
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';

// Create an Axios instance with the base URL
const api = axios.create({
  baseURL: API_BASE_URL,
  // You can add more default settings here
  // headers: { 'X-Custom-Header': 'foobar' },
});

// Fetch the configuration schema
export const fetchConfigSchema = async () => {
  try {
    const response = await api.get('/schema/config');
    return response.data;
  } catch (error) {
    // Handle the error appropriately
    throw error;
  }
};

// Fetch the configuration
export const fetchConfig = async () => {
  try {
    const response = await api.get('/config/workflow_config_xgboost_Alpha158');
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Save the configuration
export const saveConfig = async (configData) => {
  try {
    const response = await api.post('/config/workflow_config_xgboost_Alpha158', configData, {
      headers: {
        'Content-Type': 'text/yaml',
      },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Initiate data processing
export const initiateDataProcessing = async () => {
  try {
    const response = await api.post('/data/process');
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Fetch data processing history
export const fetchDataHistory = async () => {
  try {
    const response = await api.get('/data/history');
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Fetch evaluation results
export const fetchEvaluationResults = async () => {
  try {
    const response = await api.get('/evaluation/results');
    return response.data;
  } catch (error) {
    throw error;
  }
};

export default api;
