import React from 'react';
import config from '../config.json';

const MarketingAssistant: React.FC = () => {
  return (
    <div className="marketing-assistant">
      <h2>{config.brand_banner}</h2>
      <p>{config.system_role}</p>
      <h3>Focus Areas:</h3>
      <ul>
        {config.focus_areas.map((area, index) => (
          <li key={index}>{area}</li>
        ))}
      </ul>
    </div>
  );
};

export default MarketingAssistant;

