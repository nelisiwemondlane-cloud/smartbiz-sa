
import React from 'react';
import config from '../config.json'; const MarketingAssistant = () => { return ( <div className="marketing-assistant"> <h2>{config.brand_banner}</h2> <p>Focus Areas:</p> <ul> {config.focus_areas.map((area, index) => ( <li key={index}>{area}</li> ))} </ul> </div> );
}; export default MarketingAssistant;
`
`
