import React, { useState, useEffect } from 'react';

const ConfigForm = ({ configData, onSave }) => {
  const [formData, setFormData] = useState(configData);

  // Synchronize formData state with configData props
  useEffect(() => {
    setFormData(configData);
  }, [configData]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prevFormData) => ({
      ...prevFormData,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave(formData);
  };

  // Check if formData is defined before trying to render the form
  if (!formData || typeof formData !== 'object') {
    return <p>Loading configuration...</p>;
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* Iterate over formData keys and generate input fields */}
      {Object.keys(formData).map((key) => (
        <div key={key}>
          <label htmlFor={key}>{key}</label>
          <input
            type="text"
            id={key}
            name={key}
            value={formData[key] || ''} // Handle undefined values
            onChange={handleChange}
          />
        </div>
      ))}
      <button type="submit">Save Configuration</button>
    </form>
  );
};

export default ConfigForm;
