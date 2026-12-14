
.admin-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.admin-actions button {
  border: none;
  border-radius: 8px;
  padding: 11px 22px;
  font-weight: 600;
  cursor: pointer;
  font-size: 14px;
}

.admin-actions button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.admin-approve {
  background: #17334C;
  color: #FFFFFF;
}

.admin-reject {
  background: #F7E9E6;
  color: #A33B30;
}

.admin-actions button:hover:not(:disabled) {
  opacity: 0.85;
}
