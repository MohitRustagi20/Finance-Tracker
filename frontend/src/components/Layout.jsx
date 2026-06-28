import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios'; 
import { styles } from '../assets/dummyStyles';
import Navbar from './Navbar';
import Sidebar from './Sidebar';  
import { Outlet } from 'react-router-dom';
import { 
  ArrowUp, 
  ArrowDown,
  Car, 
  CreditCard, 
  DollarSign, 
  Gift, 
  Home, 
  PiggyBank, 
  ShoppingCart, 
  Utensils, 
  Zap,
  Activity, 
  TrendingUp,
  RefreshCcw,
  Clock,
  Info,
  ChevronUp,
  ChevronDown,
  PieChart
} from 'lucide-react';

const API_BASE = "http://localhost:4000/api";

const CATEGORY_ICONS = {
  Food: <Utensils className="w-4 h-4" />,
  Housing: <Home className="w-4 h-4" />,
  Transport: <Car className="w-4 h-4" />,
  Shopping: <ShoppingCart className="w-4 h-4" />,
  Entertainment: <Gift className="w-4 h-4" />,
  Utilities: <Zap className="w-4 h-4" />,
  Healthcare: <Activity className="w-4 h-4" />,
  Salary: <ArrowUp className="w-4 h-4" />,
  Freelance: <CreditCard className="w-4 h-4" />,
  Savings: <PiggyBank className="w-4 h-4" />,
};

// Filter transactions by timeframe
const filterTransactions = (transactions, frame) => {
  const now = new Date();
  const today = new Date(now).setHours(0, 0, 0, 0);

  switch (frame) {
    case "daily":
      return transactions.filter((t) => new Date(t.date) >= today);
    case "weekly": {
      const startOfWeek = new Date(today);
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      return transactions.filter((t) => new Date(t.date) >= startOfWeek);
    }
    case "monthly":
      return transactions.filter(
        (t) => new Date(t.date).getMonth() === now.getMonth()
      );
    default:
      return transactions;
  }
};

// Extract safe array from backend response payloads
const safeArrayFromResponse = (res) => {
  const body = res?.data;
  if (!body) return [];
  if (Array.isArray(body)) return body;
  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(body.incomes)) return body.incomes;
  if (Array.isArray(body.expenses)) return body.expenses;
  return [];
};

const getSavingsRating = (rate) => {
  if (rate >= 20) return "Excellent savings rate!";
  if (rate >= 10) return "Good progress this month.";
  if (rate > 0) return "Saving money, keep it up!";
  return "Expenses match or exceed income.";
};

// Get timeframe label
const getTimeFrameLabel = (frame) => {
  switch (frame) {
    case "daily": return "Today";
    case "weekly": return "This Week";
    case "monthly": return "This Month";
    default: return "All Time";
  }
};

const Layout = ({ onLogout, user }) => {
  const [transactions, setTransactions] = useState([]);
  const [timeFrame, setTimeFrame] = useState("monthly");
  const [loading, setLoading] = useState(false);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Fetch data
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const [incomeRes, expenseRes] = await Promise.all([
        axios.get(`${API_BASE}/income/get`, { headers }),
        axios.get(`${API_BASE}/expense/get`, { headers }),
      ]);

      const incomes = safeArrayFromResponse(incomeRes).map((i) => ({
        ...i,
        type: "income",
      }));
      const expenses = safeArrayFromResponse(expenseRes).map((e) => ({
        ...e,
        type: "expense",
      }));

      const allTransactions = [...incomes, ...expenses]
        .map((t) => ({
          id: t._id || t.id || t.id_str || Math.random().toString(36).slice(2),
          description: t.description || t.title || t.note || "",
          amount: t.amount != null ? Number(t.amount) : Number(t.value) || 0,
          date: t.date || t.createdAt || new Date().toISOString(),
          category: t.category || t.type || "Other",
          type: t.type,
          raw: t,
        }))
        .sort((a, b) => new Date(b.date) - new Date(a.date));

      setTransactions(allTransactions);
      setLastUpdated(new Date());
    } catch (err) {
      console.error(
        "Failed to fetch transactions",
        err?.response || err.message || err
      );
    } finally {
      setLoading(false);
    }
  };

  // Add transaction 
  const addTransaction = async (transaction) => {
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const endpoint = transaction.type === "income" ? "income/add" : "expense/add";
      await axios.post(`${API_BASE}/${endpoint}`, transaction, { headers });
      await fetchTransactions();
      return true;
    } catch (err) {
      console.error("Failed to add transaction", err?.response || err.message || err);
      throw err;
    }
  };

  // Edit transaction
  const editTransaction = async (id, transaction) => {
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const endpoint = transaction.type === "income" ? "income/update" : "expense/update";
      await axios.put(`${API_BASE}/${endpoint}/${id}`, transaction, { headers });
      await fetchTransactions();
      return true;
    } catch (err) {
      console.error("Failed to edit transaction", err?.response || err.message || err);
      throw err;
    }
  };

  // Delete transaction 
  const deleteTransaction = async (id, type) => {
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const endpoint = type === "income" ? "income/delete" : "expense/delete";
      await axios.delete(`${API_BASE}/${endpoint}/${id}`, { headers });
      await fetchTransactions();
      return true;
    } catch (err) {
      console.error("Failed to delete transaction", err?.response || err.message || err);
      throw err;
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, timeFrame),
    [transactions, timeFrame]
  );

  const stats = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    const last30DaysTransactions = transactions.filter(
      (t) => new Date(t.date) >= thirtyDaysAgo
    );

    const last30DaysIncome = last30DaysTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const last30DaysExpenses = last30DaysTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const allTimeIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const allTimeExpenses = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const savingsRate =
      last30DaysIncome > 0
        ? Math.round(((last30DaysIncome - last30DaysExpenses) / last30DaysIncome) * 100)
        : 0;

    const last60DaysAgo = new Date(now);
    last60DaysAgo.setDate(now.getDate() - 60);

    const previous30DaysTransactions = transactions.filter((t) => {
      const date = new Date(t.date);
      return date >= last60DaysAgo && date < thirtyDaysAgo;
    });

    const previous30DaysExpenses = previous30DaysTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenseChange =
      previous30DaysExpenses > 0
        ? Math.round(((last30DaysExpenses - previous30DaysExpenses) / previous30DaysExpenses) * 100)
        : 0;

    return {
      totalTransactions: transactions.length,
      last30DaysIncome,
      last30DaysExpenses,
      last30DaysSavings: last30DaysIncome - last30DaysExpenses,
      allTimeIncome,
      allTimeExpenses,
      allTimeSavings: allTimeIncome - allTimeExpenses,
      last30DaysCount: last30DaysTransactions.length,
      savingsRate,
      expenseChange,
    };
  }, [transactions]);

  //  Calculate top categories by spending
  const topCategories = useMemo(() => {
    const categoryMap = {};
    
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        categoryMap[t.category] = (categoryMap[t.category] || 0) + Number(t.amount);
      });
    
    return Object.entries(categoryMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5); // Top 5 categories
  }, [transactions]);

  const outletContext = {
    transactions: filteredTransactions,
    addTransaction,
    editTransaction,
    deleteTransaction,
    refreshTransactions: fetchTransactions,
    timeFrame,
    setTimeFrame,
    lastUpdated,
  };

  // Get timeframe label
  const timeFrameLabel = getTimeFrameLabel(timeFrame);
  
  // Toggle between showing 5 or all transactions
  const displayedTransactions = showAllTransactions 
    ? filteredTransactions 
    : filteredTransactions.slice(0, 5);

  return (
    <div className={styles.layout.root}>
      <Navbar user={user} onLogout={onLogout}/>
      <Sidebar 
        user={user} 
        isCollapsed={sidebarCollapsed} 
        setIsCollapsed={setSidebarCollapsed}
      />
      
      <div className={styles.layout.mainContainer(sidebarCollapsed)}>
        <div className={styles.header.container}>
          <div>
            <h1 className={styles.header.title}>Dashboard</h1>
            <p className={styles.header.subtitle}>Welcome Back</p>
          </div>
        </div>

        {/* Dashboard Stat Grid Cards */}
        <div className={styles.statCards.grid}>
          
          {/* Card 1: Total Balance */}
          <div className={styles.statCards.card}>
            <div className={styles.statCards.cardHeader}>
              <div>
                <p className={styles.statCards.cardTitle}>Total Balance</p>
                <p className={styles.statCards.cardValue}>
                  ${stats.allTimeSavings.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className={styles.statCards.iconContainer("teal")}>
                <DollarSign className={styles.statCards.icon("teal")}/>
              </div>
            </div>
            <p className={styles.statCards.cardFooter}>
              <span className="text-teal-600 font-medium">
                +${stats.last30DaysSavings.toLocaleString("en-US", { maximumFractionDigits: 2 })}
              </span>{" "}
              net this month
            </p>
          </div>

          {/* Card 2: 30 Days Income */}
          <div className={styles.statCards.card}>
            <div className={styles.statCards.cardHeader}>
              <div>
                <p className={styles.statCards.cardTitle}>30 Days Income</p>
                <p className={styles.statCards.cardValue}>
                  ${stats.last30DaysIncome.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className={styles.statCards.iconContainer("green")}>
                <ArrowUp className="w-4 h-4 text-green-600"/>
              </div>
            </div>
            <p className={styles.statCards.cardFooter}>
              Savings rate of{" "}
              <span className="text-green-600 font-medium">
                {stats.savingsRate}%
              </span>{" "}
              last month
            </p>
          </div>

          {/* Card 3: Monthly Expenses */}
          <div className={styles.statCards.card}>
            <div className={styles.statCards.cardHeader}>
              <div>
                <p className={styles.statCards.cardTitle}>Monthly Expenses</p>
                <p className={styles.statCards.cardValue}>
                  ${stats.last30DaysExpenses.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className={styles.statCards.iconContainer("orange")}>
                <ArrowDown className="w-4 h-4 text-orange-600 rotate-180"/>
              </div>
            </div>
            <p className={styles.statCards.cardFooter}>
              <span className={stats.expenseChange > 0 ? "text-red-600 font-medium" : "text-green-600 font-medium"}>
                {stats.expenseChange > 0 ? `+${stats.expenseChange}%` : `${stats.expenseChange}%`}
              </span>{" "}
              from last month
            </p>
          </div>

          {/* Card 4: Savings Rate */}
          <div className={styles.statCards.card}>
            <div className={styles.statCards.cardHeader}>
              <div>
                <p className={styles.statCards.cardTitle}>Savings Rate</p>
                <p className={styles.statCards.cardValue}>
                  {stats.savingsRate}%
                </p>
              </div>
              <div className={styles.statCards.iconContainer("blue")}>
                <PiggyBank className="w-4 h-4 text-blue-600"/>
              </div>
            </div>
            <p className={styles.statCards.cardFooter}>
              {getSavingsRating(stats.savingsRate)}
            </p>
          </div>
        </div>

        <div className={styles.grid.main}>
          <div className={styles.grid.leftColumn}>
            <div className={styles.cards.base}>
              <div className={styles.cards.header}>
                <h3 className={styles.cards.title}>
                  <TrendingUp className="w-6 h-6 text-teal-500"/>
                  Financial Overview
                  <span className="text-sm text-gray-500 font-normal">
                    ({timeFrameLabel})
                  </span>
                </h3>
              </div>
              <Outlet context={outletContext}/>
            </div>
          </div>

          {/* Right side - Recent Transactions & Spending by Category */}
          <div className={styles.grid.rightColumn}>
            
            {/* Recent Transactions Card */}
            <div className={styles.cards.base}>
              <div className={styles.transactions.cardHeader}>
                <h3 className={styles.transactions.cardTitle}>
                  <Clock className="w-6 h-6 text-purple-500"/>
                  Recent Transactions
                </h3>
                <button 
                  onClick={fetchTransactions} 
                  disabled={loading} 
                  className={styles.transactions.refreshButton}
                >
                  <RefreshCcw className={styles.transactions.refreshIcon(loading)}/>
                </button>
              </div>
              
              <div className={styles.transactions.dataStackingInfo}>
                <Info className={styles.transactions.dataStackingIcon}/>
                <span>Transactions are stacked by date (newest first)</span>
              </div>

              <div className="styles.transaction.listContainer">
                {displayedTransactions.map((transaction) => {  
                  const { id, type, category, description, date, amount } = transaction;
                  return (  
                    <div key={id} className={styles.transactions.transactionItem}>
                      <div className="flex items-center gap-1 md:gap-4 lg:gap-3">  
                        <div className={`p-2 rounded-lg ${
                          styles.colors.transaction.bg(type)
                        }`}>
                          {CATEGORY_ICONS[category] || <DollarSign className={styles.transactions.icon} />}  
                        </div>
                        <div className={styles.transactions.details}>
                          <p className={styles.transactions.description}>
                            {description}
                          </p>
                          <p className={styles.transactions.meta}>
                            {new Date(date).toLocaleDateString()}
                            <span className="ml-2 capitalize">
                              {category}
                            </span>
                          </p>
                        </div>
                      </div>
                      <span className={styles.colors.transaction.text(type)}>
                        {type === "income" ? "+" : "-"}${Number(amount).toFixed(2)}
                      </span>
                    </div>
                  );  
                })}
                
                {displayedTransactions.length === 0 && ( 
                  <div className={styles.transactions.emptyState}>
                    <div className={styles.transactions.emptyIconContainer}>
                      <Clock className={styles.transactions.emptyIcon}/>
                    </div>
                    <p className={styles.transactions.emptyText}>
                      No Recent Transactions
                    </p>
                  </div>
                )}
                
                {displayedTransactions.length > 0 && filteredTransactions.length > 5 && (
                  <div className={styles.transactions.viewAllContainer}>
                    <button 
                      onClick={() => setShowAllTransactions(!showAllTransactions)} 
                      className={styles.transactions.viewAllButton}
                    >
                      {showAllTransactions ? (
                        <>
                          <ChevronUp className="w-5 h-5"/>
                          Show Less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-5 h-5"/>
                          View All Transactions ({filteredTransactions.length})
                        </>
                      )}
                    </button> 
                  </div>
                )}
              </div>
            </div>

            {/* Spending by Category Card */}
            <div className={styles.cards.base}>
              <h3 className={styles.categories.title}>
                <PieChart className={styles.categories.titleIcon}/>
                Spending By Category
              </h3>
              <div className={styles.categories.list}>
                {topCategories.length > 0 ? (
                  topCategories.map(([category, amount]) => (
                    <div key={category} className={styles.categories.categoryItem}>
                      <div className="flex items-center gap-3">
                        <div className={styles.categories.categoryIconContainer}>
                          {CATEGORY_ICONS[category] || (
                            <DollarSign className={styles.categories.categoryIcon}/>
                          )}
                        </div>
                        <span className={styles.categories.categoryName}>
                          {category}
                        </span>
                      </div>
                      <span className={styles.categories.categoryAmount}>
                        ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">
                    No expense data available
                  </p>
                )}
              </div>
              
              <div className={styles.categories.summaryContainer}>
                <div className={styles.categories.summaryGrid}>
                  <div className={styles.categories.summaryIncomeCard}>
                    <p className={styles.categories.summaryTitle}>
                      Total Income
                    </p>
                    <p className={styles.categories.summaryValue}>
                      ${stats.allTimeIncome.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className={styles.categories.summaryExpenseCard}>
                    <p className={styles.categories.summaryTitle}>
                      Total Expense
                    </p>
                    <p className={styles.categories.summaryValue}>
                      ${stats.allTimeExpenses.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default Layout;