import React from 'react';
import WalletInterface from '../WalletInterface';

const WalletDemo = () => {
  const customButton = (
    <button style={{
      padding: '12px 24px',
      background: '#10b981',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '16px',
      cursor: 'pointer',
      fontWeight: '600'
    }}>
      💰 Open Wallet
    </button>
  );

  return (
    <div style={{ padding: '40px' }}>
      <h2>Wallet Interface Examples</h2>
      
      <div style={{ marginTop: '30px' }}>
        <h3>Default Trigger Button:</h3>
        <WalletInterface />
      </div>
      
      <div style={{ marginTop: '30px' }}>
        <h3>Custom Trigger Button:</h3>
        <WalletInterface customTrigger={customButton} />
      </div>
      
      <div style={{ marginTop: '30px' }}>
        <h3>Custom Link Trigger:</h3>
        <WalletInterface 
          customTrigger={
            <a href="#" style={{ color: '#667eea', textDecoration: 'underline' }}>
              Click here to manage your wallet
            </a>
          } 
        />
      </div>
    </div>
  );
};

export default WalletDemo;