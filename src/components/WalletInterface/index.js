import React, { useState } from 'react';
import { useWallet } from '../../context/WalletContext';
import './index.css';

const WalletInterface = ({ customTrigger }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('send');
  const [sendAmount, setSendAmount] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [txStatus, setTxStatus] = useState({ type: '', message: '' });
  const [isSending, setIsSending] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showNetworkSelector, setShowNetworkSelector] = useState(false);
  const [currentChainId, setCurrentChainId] = useState(null);

  const {
    account,
    balance,
    isConnected,
    isLoading,
    error,
    transactions,
    network,
    connectWallet,
    disconnectWallet,
    sendTransaction,
    refreshBalance,
    switchNetwork,
    isTestnet,
    getFaucetUrl,
    getCurrentChainId
  } = useWallet();

  const handleOpen = async () => {
    setIsOpen(true);
    if (isConnected) {
      refreshBalance();
      const chainId = await getCurrentChainId();
      setCurrentChainId(chainId);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setTxStatus({ type: '', message: '' });
  };

  const validateAddress = (address) => {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  };

  const handleSendETH = async (e) => {
    e.preventDefault();
    setTxStatus({ type: '', message: '' });

    if (!recipientAddress || !sendAmount) {
      setTxStatus({ type: 'error', message: 'Please fill in all fields' });
      return;
    }

    if (!validateAddress(recipientAddress)) {
      setTxStatus({ type: 'error', message: 'Invalid Ethereum address' });
      return;
    }

    // Improved amount validation
    const amountNumber = parseFloat(sendAmount);
    const balanceNumber = parseFloat(balance);
    
    if (isNaN(amountNumber) || amountNumber <= 0) {
      setTxStatus({ type: 'error', message: 'Please enter a valid amount greater than 0' });
      return;
    }

    if (amountNumber > balanceNumber) {
      setTxStatus({ type: 'error', message: 'Insufficient balance' });
      return;
    }

    // Check for very small amounts that might cause precision issues
    if (amountNumber < 0.000000001) {
      setTxStatus({ type: 'error', message: 'Amount is too small (minimum 0.000000001 ETH)' });
      return;
    }

    setIsSending(true);
    try {
      // Convert to string with proper precision to avoid floating point issues
      const preciseAmount = amountNumber.toString();
      const txHash = await sendTransaction(recipientAddress, preciseAmount);
      setTxStatus({ 
        type: 'success', 
        message: `Transaction sent successfully! Hash: ${txHash.slice(0, 10)}...` 
      });
      setSendAmount('');
      setRecipientAddress('');
    } catch (err) {
      setTxStatus({ type: 'error', message: err.message });
    } finally {
      setIsSending(false);
    }
  };

  const copyAddress = () => {
    if (account) {
      navigator.clipboard.writeText(account);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatBalance = (bal) => {
    return parseFloat(bal).toFixed(4);
  };

  const handleNetworkSwitch = async (chainId) => {
    try {
      await switchNetwork(chainId);
      setShowNetworkSelector(false);
      setCurrentChainId(chainId);
      await refreshBalance();
    } catch (err) {
      console.error('Failed to switch network:', err);
      setTxStatus({ type: 'error', message: 'Failed to switch network' });
    }
  };

  const TriggerButton = () => {
    if (customTrigger) {
      return React.cloneElement(customTrigger, { onClick: handleOpen });
    }
    return (
      <button className="wallet-trigger-btn" onClick={handleOpen}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <rect x="3" y="7" width="18" height="10" rx="2" strokeWidth="2"/>
          <path d="M7 7V5a2 2 0 012-2h6a2 2 0 012 2v2" strokeWidth="2"/>
          <circle cx="12" cy="12" r="1" fill="currentColor"/>
        </svg>
        {isConnected ? formatAddress(account) : 'Connect Wallet'}
      </button>
    );
  };

  if (!isOpen) {
    return <TriggerButton />;
  }

  return (
    <>
      <TriggerButton />
      <div className="wallet-overlay" onClick={handleClose}>
        <div className="wallet-modal" onClick={(e) => e.stopPropagation()}>
          <div className="wallet-header">
            <h2>Wallet Interface</h2>
            <button className="close-btn" onClick={handleClose}>×</button>
          </div>

          {!isConnected ? (
            <div className="wallet-connect-section">
              <div className="connect-prompt">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="3" y="7" width="18" height="10" rx="2" strokeWidth="2"/>
                  <path d="M7 7V5a2 2 0 012-2h6a2 2 0 012 2v2" strokeWidth="2"/>
                </svg>
                <h3>Connect Your Wallet</h3>
                <p>Connect your MetaMask wallet to start sending and receiving ETH</p>
                <button 
                  className="connect-btn" 
                  onClick={connectWallet}
                  disabled={isLoading}
                >
                  {isLoading ? 'Connecting...' : 'Connect MetaMask'}
                </button>
                {error && <div className="error-message">{error}</div>}
              </div>
            </div>
          ) : (
            <div className="wallet-content">
              <div className="wallet-info">
                <div className="info-row">
                  <span className="label">Network:</span>
                  <div className="network-value">
                    <span className={`value ${isTestnet(currentChainId) ? 'testnet' : 'mainnet'}`}>
                      {network}
                      {isTestnet(currentChainId) && <span className="testnet-badge">TEST</span>}
                    </span>
                    <button className="network-switch-btn" onClick={() => setShowNetworkSelector(!showNetworkSelector)}>
                      ⚙️
                    </button>
                  </div>
                </div>
                <div className="info-row">
                  <span className="label">Address:</span>
                  <span className="value address">
                    {formatAddress(account)}
                    <button className="copy-btn" onClick={copyAddress}>
                      {copiedAddress ? '✓' : '📋'}
                    </button>
                  </span>
                </div>
                <div className="info-row">
                  <span className="label">Balance:</span>
                  <span className="value balance">{formatBalance(balance)} ETH</span>
                </div>
              </div>

              {showNetworkSelector && (
                <div className="network-selector">
                  <h4>Select Network</h4>
                  <div className="network-list">
                    <button 
                      className="network-button mainnet" 
                      onClick={() => handleNetworkSwitch(1)}
                    >
                      <div className="network-info">
                        <span className="network-name">Ethereum Mainnet</span>
                        <span className="network-desc">Production network</span>
                      </div>
                      <span className="network-badge mainnet-badge">LIVE</span>
                    </button>
                    <button 
                      className="network-button testnet" 
                      onClick={() => handleNetworkSwitch(11155111)}
                    >
                      <div className="network-info">
                        <span className="network-name">Sepolia Testnet</span>
                        <span className="network-desc">Test network with free ETH</span>
                      </div>
                      <span className="network-badge testnet-badge">TEST</span>
                    </button>
                  </div>
                </div>
              )}

              {isTestnet(currentChainId) && getFaucetUrl(currentChainId) && (
                <div className="testnet-notice">
                  <div className="notice-content">
                    <span className="notice-icon">ℹ️</span>
                    <span>You're on a testnet. Need test tokens?</span>
                    <a 
                      href={getFaucetUrl(currentChainId)} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="faucet-link"
                    >
                      Get from faucet →
                    </a>
                  </div>
                </div>
              )}

              <div className="wallet-tabs">
                <button 
                  className={`tab ${activeTab === 'send' ? 'active' : ''}`}
                  onClick={() => setActiveTab('send')}
                >
                  Send
                </button>
                <button 
                  className={`tab ${activeTab === 'receive' ? 'active' : ''}`}
                  onClick={() => setActiveTab('receive')}
                >
                  Receive
                </button>
                <button 
                  className={`tab ${activeTab === 'history' ? 'active' : ''}`}
                  onClick={() => setActiveTab('history')}
                >
                  History
                </button>
              </div>

              <div className="tab-content">
                {activeTab === 'send' && (
                  <form className="send-form" onSubmit={handleSendETH}>
                    <div className="form-group">
                      <label>Recipient Address</label>
                      <input
                        type="text"
                        placeholder="0x..."
                        value={recipientAddress}
                        onChange={(e) => setRecipientAddress(e.target.value)}
                        disabled={isSending}
                      />
                    </div>
                    <div className="form-group">
                      <label>Amount (ETH)</label>
                      <div className="amount-input-wrapper">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          placeholder="0.00"
                          value={sendAmount}
                          onChange={(e) => setSendAmount(e.target.value)}
                          disabled={isSending}
                        />
                        <button
                          type="button"
                          className="max-btn"
                          onClick={() => setSendAmount(balance)}
                          disabled={isSending}
                        >
                          MAX
                        </button>
                      </div>
                      <div className="balance-hints">
                        <span className="balance-hint">
                          Available: {formatBalance(balance)} ETH
                        </span>
                        {sendAmount && !isNaN(parseFloat(sendAmount)) && (
                          <span className="amount-preview">
                            Sending: {parseFloat(sendAmount).toFixed(6)} ETH
                          </span>
                        )}
                      </div>
                    </div>
                    {txStatus.message && (
                      <div className={`status-message ${txStatus.type}`}>
                        {txStatus.message}
                      </div>
                    )}
                    <button 
                      type="submit" 
                      className="send-btn"
                      disabled={isSending}
                    >
                      {isSending ? 'Sending...' : 'Send ETH'}
                    </button>
                  </form>
                )}

                {activeTab === 'receive' && (
                  <div className="receive-section">
                    <div className="qr-placeholder">
                      <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <rect x="3" y="3" width="8" height="8" strokeWidth="2"/>
                        <rect x="13" y="3" width="8" height="8" strokeWidth="2"/>
                        <rect x="3" y="13" width="8" height="8" strokeWidth="2"/>
                        <rect x="13" y="13" width="8" height="8" strokeWidth="2"/>
                        <rect x="6" y="6" width="2" height="2" fill="currentColor"/>
                        <rect x="16" y="6" width="2" height="2" fill="currentColor"/>
                        <rect x="6" y="16" width="2" height="2" fill="currentColor"/>
                        <rect x="16" y="16" width="2" height="2" fill="currentColor"/>
                      </svg>
                    </div>
                    <div className="address-display">
                      <label>Your Address</label>
                      <div className="address-box">
                        <code>{account}</code>
                        <button className="copy-full-btn" onClick={copyAddress}>
                          {copiedAddress ? 'Copied!' : 'Copy Address'}
                        </button>
                      </div>
                    </div>
                    <p className="receive-hint">
                      Share this address to receive ETH
                    </p>
                  </div>
                )}

                {activeTab === 'history' && (
                  <div className="history-section">
                    {transactions.length === 0 ? (
                      <div className="no-transactions">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                          <circle cx="12" cy="12" r="10" strokeWidth="2"/>
                          <path d="M12 6v6l4 2" strokeWidth="2"/>
                        </svg>
                        <p>No transactions yet</p>
                      </div>
                    ) : (
                      <div className="transaction-list">
                        {transactions.map((tx, index) => (
                          <div key={index} className="transaction-item">
                            <div className="tx-icon">
                              {tx.type === 'sent' ? '↑' : '↓'}
                            </div>
                            <div className="tx-details">
                              <div className="tx-type">
                                {tx.type === 'sent' ? 'Sent' : 'Received'}
                              </div>
                              <div className="tx-address">
                                {tx.type === 'sent' ? 'To: ' : 'From: '}
                                {formatAddress(tx.type === 'sent' ? tx.to : tx.from)}
                              </div>
                              <div className="tx-time">
                                {new Date(tx.timestamp).toLocaleString()}
                              </div>
                            </div>
                            <div className="tx-amount">
                              {tx.type === 'sent' ? '-' : '+'}
                              {tx.amount} ETH
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="wallet-footer">
                <button className="disconnect-btn" onClick={disconnectWallet}>
                  Disconnect Wallet
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default WalletInterface;