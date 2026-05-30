// pages/models.js
import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import axios from 'axios';
import { Container, Typography, Paper, Box, CircularProgress, Alert } from '@mui/material';
import ModelTraining from '../components/ModelManagement/ModelTraining';
import TrainingStatus from '../components/ModelManagement/TrainingStatus';

export default function ModelsPage() {
  const [trainingStatus, setTrainingStatus] = useState('Idle'); // Idle, Training, Completed, Error
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTrainingStatus = async () => {
      try {
        const response = await axios.get('/api/model/status');
        setTrainingStatus(response.data.status);
      } catch (error) {
        console.error('Failed to fetch training status:', error);
        setError('Failed to fetch training status. Please try again later.');
        setTrainingStatus('Error');
      }
    };

    fetchTrainingStatus();
  }, []);

  const handleTrainModel = async () => {
    setError(null);
    setTrainingStatus('Training');
    try {
      await axios.post('/api/model/train');
      setTrainingStatus('Completed');
    } catch (error) {
      console.error('Failed to start model training:', error);
      setError('Failed to start model training. Please try again.');
      setTrainingStatus('Error');
    }
  };

  return (
    <>
      <Head>
        <title>Model Management</title>
      </Head>

      <Container maxWidth="md">
        <Paper elevation={3} style={{ padding: '2rem', marginTop: '2rem' }}>
          <Typography variant="h3" component="h1" gutterBottom>
            Model Management
          </Typography>
          {error && <Alert severity="error" style={{ marginBottom: '1rem' }}>{error}</Alert>}
          {trainingStatus === 'Training' && (
            <Box display="flex" justifyContent="center" alignItems="center" marginBottom="2rem">
              <CircularProgress />
              <Typography variant="subtitle1" style={{ marginLeft: '1rem' }}>
                Training in progress...
              </Typography>
            </Box>
          )}
          <ModelTraining onTrain={handleTrainModel} />
          <TrainingStatus status={trainingStatus} />
        </Paper>
      </Container>

      {/* Global styles can be moved to a separate file if used across multiple components/pages */}
      <style jsx global>{`
        body {
          background-color: #f5f5f5;
          font-family: 'Roboto', 'Helvetica', 'Arial', sans-serif;
        }
      `}</style>
    </>
  );
}
