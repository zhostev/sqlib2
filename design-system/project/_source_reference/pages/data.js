import React, { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import axios from 'axios';
import { Button, CircularProgress, Alert, Container, Typography, List, ListItem, ListItemText, Paper, Box } from '@mui/material';

// Get the backend URL from environment variables, defaulting to 'http://localhost:5000' if not set
const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

export default function DataPage() {
  const [dataStatus, setDataStatus] = useState('Idle');
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);

  const fetchDataHistory = useCallback(async () => {
    setDataStatus('Fetching');
    setError(null);
    try {
      const response = await axios.get(`${backendUrl}/api/data/history`);
      setHistory(response.data);
      setDataStatus('Idle');
    } catch (error) {
      console.error('Failed to fetch data history:', error);
      setError('Failed to fetch data history. Please try again later.');
      setDataStatus('Error');
    }
  }, []);

  useEffect(() => {
    fetchDataHistory();
  }, [fetchDataHistory]);

  const initiateDataProcess = async () => {
    setDataStatus('Processing');
    setError(null);
    try {
      const response = await axios.post(`${backendUrl}/api/data/initiate`);
      setDataStatus('Completed');
      setHistory(prevHistory => [...prevHistory, response.data]);
    } catch (error) {
      console.error('Failed to initiate data process:', error);
      setError('Failed to initiate data process. Please try again.');
      setDataStatus('Error');
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleString();
  };

  return (
    <>
      <Head>
        <title>Data Management</title>
      </Head>

      <Container maxWidth="md">
        <Paper elevation={3} style={{ padding: '2rem', marginTop: '2rem' }}>
          <Typography variant="h3" component="h1" gutterBottom>
            Data Management
          </Typography>
          {error && <Alert severity="error" style={{ marginBottom: '1rem' }}>{error}</Alert>}
          <Box display="flex" justifyContent="center" marginBottom="2rem">
            <Button
              variant="contained"
              color="primary"
              onClick={initiateDataProcess}
              disabled={dataStatus === 'Processing'}
              startIcon={dataStatus === 'Processing' ? <CircularProgress size={24} /> : null}
            >
              {dataStatus === 'Processing' ? 'Processing...' : 'Initiate Data Process'}
            </Button>
          </Box>
          <Typography variant="h5" component="h2" gutterBottom>
            Current Status: {dataStatus}
          </Typography>
          <Typography variant="h6" component="h3" gutterBottom>
            History
          </Typography>
          <List>
            {history.length === 0 && dataStatus !== 'Fetching' ? (
              <Typography>No history available.</Typography>
            ) : (
              history.map((entry, index) => (
                <ListItem key={index}>
                  <ListItemText
                    primary={`Status: ${entry.status || 'Unknown'}`}
                    secondary={`Timestamp: ${formatTimestamp(entry.timestamp)}`}
                  />
                </ListItem>
              ))
            )}
          </List>
        </Paper>
      </Container>
    </>
  );
}
