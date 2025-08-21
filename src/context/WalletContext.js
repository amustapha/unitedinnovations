import React, { createContext, useState, useContext, useEffect } from 'react';
import Web3 from 'web3';

const WalletContext = createContext();

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
};

export const WalletProvider = ({ children }) => {
  const [web3, setWeb3] = useState(null);
  const [account, setAccount] = useState(null);
  const [balance, setBalance] = useState('0');
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [network, setNetwork] = useState(null);

  const connectWallet = async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (typeof window.ethereum !== 'undefined') {
        const web3Instance = new Web3(window.ethereum);
        
        const accounts = await window.ethereum.request({ 
          method: 'eth_requestAccounts' 
        });
        
        if (accounts.length > 0) {
          setWeb3(web3Instance);
          setAccount(accounts[0]);
          setIsConnected(true);
          
          const balanceWei = await web3Instance.eth.getBalance(accounts[0]);
          const balanceEth = web3Instance.utils.fromWei(balanceWei, 'ether');
          setBalance(balanceEth);
          
          const chainId = await web3Instance.eth.getChainId();
          setNetwork(getNetworkName(chainId));
        }
      } else {
        setError('Please install MetaMask to use this feature');
      }
    } catch (err) {
      setError(err.message || 'Failed to connect wallet');
    } finally {
      setIsLoading(false);
    }
  };

  const disconnectWallet = () => {
    setWeb3(null);
    setAccount(null);
    setBalance('0');
    setIsConnected(false);
    setTransactions([]);
    setNetwork(null);
  };

  const refreshBalance = async () => {
    if (web3 && account) {
      try {
        const balanceWei = await web3.eth.getBalance(account);
        const balanceEth = web3.utils.fromWei(balanceWei, 'ether');
        setBalance(balanceEth);
      } catch (err) {
        console.error('Failed to refresh balance:', err);
      }
    }
  };

  const sendTransaction = async (toAddress, amount) => {
    if (!web3 || !account) {
      throw new Error('Wallet not connected');
    }

    try {
      // Ensure amount is a string for precise conversion
      const amountStr = typeof amount === 'string' ? amount : amount.toString();
      
      // Validate amount before conversion
      const amountNumber = parseFloat(amountStr);
      if (isNaN(amountNumber) || amountNumber <= 0) {
        throw new Error('Invalid amount');
      }

      // Convert to Wei with proper precision handling
      console.log("amountStr", amountStr);
      const amountWei = web3.utils.toWei(amountStr, 'ether');
      console.log("amountWei", amountWei);
      
      // Convert Wei to hex properly - use Web3's numberToHex for proper conversion
      const hexValue = web3.utils.numberToHex(amountWei);
      console.log("hexValue", hexValue);
      
      console.log('Sending transaction:', {
        amount: amountStr,
        amountWei: amountWei,
        hexValue: hexValue,
        to: toAddress
      });
      
      const txHash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: account,
          to: toAddress,
          value: hexValue,
        }],
      });

      const newTransaction = {
        hash: txHash,
        from: account,
        to: toAddress,
        amount: parseFloat(amountStr),
        timestamp: new Date().toISOString(),
        type: 'sent'
      };

      setTransactions(prev => [newTransaction, ...prev]);
      await refreshBalance();
      
      return txHash;
    } catch (err) {
      console.error('Transaction error:', err);
      throw new Error(err.message || 'Transaction failed');
    }
  };

  const getNetworkName = (chainId) => {
    const networks = {
      1: 'Ethereum Mainnet',
      11155111: 'Sepolia Testnet',
    };
    return networks[chainId] || `Unsupported Network (${chainId})`;
  };

  const isTestnet = (chainId) => {
    return Number(chainId) === 11155111;
  };

  const switchNetwork = async (chainId) => {
    if (!window.ethereum) {
      throw new Error('MetaMask not installed');
    }

    const chainIdHex = `0x${chainId.toString(16)}`;

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: chainIdHex }],
      });
    } catch (error) {
      if (error.code === 4902) {
        const networkParams = getNetworkParams(chainId);
        if (networkParams) {
          try {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [networkParams],
            });
          } catch (addError) {
            throw new Error('Failed to add network');
          }
        } else {
          throw new Error('Network configuration not available');
        }
      } else {
        throw error;
      }
    }
  };

  const getNetworkParams = (chainId) => {
    const networks = {
      1: {
        chainId: '0x1',
        chainName: 'Ethereum Mainnet',
        nativeCurrency: {
          name: 'Ether',
          symbol: 'ETH',
          decimals: 18,
        },
        rpcUrls: ['https://mainnet.infura.io/v3/'],
        blockExplorerUrls: ['https://etherscan.io/'],
      },
      11155111: {
        chainId: '0x' + (11155111).toString(16),
        chainName: 'Sepolia Testnet',
        nativeCurrency: {
          name: 'SepoliaETH',
          symbol: 'SEP',
          decimals: 18,
        },
        rpcUrls: ['https://sepolia.infura.io/v3/'],
        blockExplorerUrls: ['https://sepolia.etherscan.io/'],
      },
    };
    return networks[chainId];
  };

  const getFaucetUrl = (chainId) => {
    if (chainId === 11155111) {
      return 'https://sepoliafaucet.com/';
    }
    return null;
  };

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else if (accounts[0] !== account) {
          setAccount(accounts[0]);
          refreshBalance();
        }
      });

      window.ethereum.on('chainChanged', (chainId) => {
        const newChainId = parseInt(chainId, 16);
        setNetwork(getNetworkName(newChainId));
        refreshBalance();
      });
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners('accountsChanged');
        window.ethereum.removeAllListeners('chainChanged');
      }
    };
  }, [account]);

  const getCurrentChainId = async () => {
    if (web3) {
      return await web3.eth.getChainId();
    }
    return null;
  };

  const value = {
    web3,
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
    getCurrentChainId,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};