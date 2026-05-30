import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { useForm, Controller } from 'react-hook-form';
import {
  TextField,
  Button,
  CircularProgress,
  Snackbar,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Container, // Importing Container
  Box, // Importing Box for layout purposes
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { LocalizationProvider, DateTimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from 'axios';
import yaml from 'js-yaml';

export default function ConfigPage() {
  const { control, handleSubmit, setValue } = useForm();
  const [isLoading, setIsLoading] = useState(true);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [configData, setConfigData] = useState({});

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

  // Helper function to convert a value to a Date object if it is a valid date string
  const convertToDateObject = (value) => {
    if (!value) return null; // Return null for falsy values
    const date = new Date(value);
    return isNaN(date) ? null : date; // Return null for invalid dates
  };

  // Helper function to set form values
  const setFormValues = (config) => {
    // Loop through each config section and set the values
    Object.keys(config).forEach(section => {
      Object.keys(config[section]).forEach(key => {
        const isDate = key.toLowerCase().includes('time');
        const value = config[section][key];
        setValue(`${section}.${key}`, isDate ? convertToDateObject(value) : value, { shouldDirty: true });
      });
    });
  };

  useEffect(() => {
    const fetchConfig = async () => {
      setIsLoading(true);
      try {
        const configResponse = await axios.get(`${backendUrl}/config/all`);
        setConfigData(configResponse.data); // Store the config data in state
        setFormValues(configResponse.data); // Set form values
      } catch (error) {
        console.error('Failed to fetch config:', error);
        setSnackbarMessage('Failed to fetch config: ' + error.message);
        setSnackbarOpen(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchConfig();
  }, [backendUrl, setValue]);

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const yamlData = yaml.dump(data);
      const saveResponse = await axios.put(`${backendUrl}/config/all`, yamlData, {
        headers: {
          'Content-Type': 'text/yaml',
        },
      });
      if (saveResponse.status === 200) {
        setSnackbarMessage('Config saved successfully!');
      } else {
        setSnackbarMessage('Failed to save config.');
      }
    } catch (error) {
      console.error('Failed to save config:', error);
      setSnackbarMessage('Failed to save config: ' + error.message);
    } finally {
      setIsLoading(false);
      setSnackbarOpen(true);
    }
  };

  // Close the snackbar
  const handleCloseSnackbar = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    setSnackbarOpen(false);
  };

  // Helper function to render text fields
  const renderTextField = (name, label) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => <TextField {...field} label={label} variant="outlined" fullWidth />}
    />
  );

  // Helper function to render DateTimePicker with TextField
  const renderDateTimePicker = (name, label) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <DateTimePicker
            label={label}
            {...field}
            renderInput={(params) => <TextField {...params} fullWidth />}
            onChange={(date) => setValue(name, date, { shouldDirty: true })}
          />
        </LocalizationProvider>
      )}
    />
  );

  // Render function for each accordion section
  const renderAccordionSection = (section, label) => (
    <Accordion>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography>{label}</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Container maxWidth="sm"> {/* Content contained within a narrower container */}
          {Object.keys(configData[section] || {}).map((key) => {
            const isDate = key.toLowerCase().includes('time');
            return isDate ? renderDateTimePicker(`${section}.${key}`, key) : renderTextField(`${section}.${key}`, key);
          })}
        </Container>
      </AccordionDetails>
    </Accordion>
  );

  return (
    <Container maxWidth="md"> {/* Page content contained within a medium-width container */}
      <Head>
        <title>Configuration Management</title>
      </Head>

      <main>
        <h1>Configuration Management</h1>
        {isLoading ? (
          <Box display="flex" justifyContent="center"> {/* Center the CircularProgress */}
            <CircularProgress />
          </Box>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)}>
            {renderAccordionSection('general', 'General Configuration')}
            {renderAccordionSection('data_handler', 'Data Handler Configuration')}
            {renderAccordionSection('model', 'Model Configuration')} {/* Model configuration section */}
            {renderAccordionSection('strategy', 'Strategy Configuration')} {/* Strategy configuration section */}
            {/* ... other accordions for different config sections ... */}
            <Button type="submit" variant="contained" color="primary" style={{ marginTop: '20px' }}>
              Save Configuration
            </Button>
          </form>
        )}
      </main>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        message={snackbarMessage}
      />

      {/* styles and other JSX */}
    </Container>
  );
}
