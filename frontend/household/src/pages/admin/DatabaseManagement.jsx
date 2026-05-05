import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Database, Users, Calendar, MessageSquare, FileText, Download, RefreshCw } from 'lucide-react';
import './DatabaseManagement.css';

const DatabaseManagement = () => {
  const [dbStats, setDbStats] = useState({});
  const [collections, setCollections] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [collectionData, setCollectionData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    fetchDatabaseStats();
    fetchCollections();
  }, []);

  const fetchDatabaseStats = async () => {
    try {
      const response = await axios.get('/api/admin/database/stats');
      setDbStats(response.data);
    } catch (error) {
      console.error('Error fetching database stats:', error);
    }
  };

  const fetchCollections = async () => {
    try {
      const response = await axios.get('/api/admin/database/collections');
      setCollections(response.data);
    } catch (error) {
      console.error('Error fetching collections:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCollectionData = async (collectionName) => {
    setDataLoading(true);
    try {
      const response = await axios.get(`/api/admin/database/collections/${collectionName}`);
      setCollectionData(response.data);
      setSelectedCollection(collectionName);
    } catch (error) {
      console.error('Error fetching collection data:', error);
    } finally {
      setDataLoading(false);
    }
  };

  const exportCollection = async (collectionName) => {
    try {
      const response = await axios.get(`/api/admin/database/export/${collectionName}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${collectionName}_export.json`;
      a.click();
    } catch (error) {
      console.error('Error exporting collection:', error);
    }
  };


  const getCollectionIcon = (name) => {
    const icons = {
      users: <Users className="collection-icon" />,
      bookings: <Calendar className="collection-icon" />,
      disputes: <MessageSquare className="collection-icon" />,
      auditlogs: <FileText className="collection-icon" />
    };
    return icons[name.toLowerCase()] || <Database className="collection-icon" />;
  };

  const formatValue = (value) => {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'object') return JSON.stringify(value, null, 2);
    if (typeof value === 'string' && value.length > 50) return value.substring(0, 50) + '...';
    return String(value);
  };

  if (loading) return <div className="loading">Loading database information...</div>;

  return (
    <div className="database-management">
      <div className="page-header">
        <h1>Database Management</h1>
        <p>Monitor database collections, view data, and export information</p>
      </div>

      <div className="db-overview">
        <div className="overview-card">
          <div className="card-header">
            <Database className="card-icon" />
            <h3>Database Overview</h3>
          </div>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-label">Total Collections</span>
              <span className="stat-value">{collections.length}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Total Documents</span>
              <span className="stat-value">{dbStats.totalDocuments || 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Database Size</span>
              <span className="stat-value">{dbStats.size || 'N/A'}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Last Updated</span>
              <span className="stat-value">{new Date().toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="database-content">
        <div className="collections-panel">
          <div className="panel-header">
            <h3>Collections</h3>
            <button 
              className="refresh-btn"
              onClick={() => {
                fetchDatabaseStats();
                fetchCollections();
              }}
            >
              <RefreshCw size={16} />
            </button>
          </div>
          
          <div className="collections-list">
            {collections.map(collection => (
              <div 
                key={collection.name}
                className={`collection-item ${selectedCollection === collection.name ? 'active' : ''}`}
                onClick={() => fetchCollectionData(collection.name)}
              >
                <div className="collection-info">
                  {getCollectionIcon(collection.name)}
                  <div className="collection-details">
                    <h4>{collection.name}</h4>
                    <span className="document-count">{collection.count} documents</span>
                  </div>
                </div>
                <button 
                  className="export-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    exportCollection(collection.name);
                  }}
                >
                  <Download size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="data-panel">
          {selectedCollection ? (
            <>
              <div className="panel-header">
                <h3>{selectedCollection} Data</h3>
                <div className="panel-actions">
                  <span className="record-count">{collectionData.length} records</span>
                  <button 
                    className="export-btn"
                    onClick={() => exportCollection(selectedCollection)}
                  >
                    <Download size={16} />
                    Export
                  </button>
                </div>
              </div>

              {dataLoading ? (
                <div className="data-loading">Loading collection data...</div>
              ) : (
                <div className="data-table-container">
                  {collectionData.length > 0 ? (
                    <table className="data-table">
                      <thead>
                        <tr>
                          {Object.keys(collectionData[0]).map(key => (
                            <th key={key}>{key}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {collectionData.slice(0, 100).map((item, index) => (
                          <tr key={index}>
                            {Object.values(item).map((value, valueIndex) => (
                              <td key={valueIndex} title={formatValue(value)}>
                                {formatValue(value)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="no-data">No data found in this collection</div>
                  )}
                  
                  {collectionData.length > 100 && (
                    <div className="data-pagination">
                      <p>Showing first 100 records of {collectionData.length} total records</p>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="no-selection">
              <Database size={64} className="no-selection-icon" />
              <h3>Select a Collection</h3>
              <p>Choose a collection from the left panel to view its data</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DatabaseManagement;