import React, { useEffect, useState, useRef } from "react";
import { pb } from "../../pocketbase";
import { useNavigate } from "react-router-dom";

interface Load {
  id: string;
  name: string;
  user: string;
  volume: string;
  fromLoc: string;
  toLoc: string;
  InAdvanceMethod: boolean;
  telegram: string;
  paymentMethod: string;
  date: string;
  phoneNumber: any;
  car: string;
  price: string;
  created: string;
  updated: string;
  expand: any;
}

interface City {
  id: string;
  name: string;
  created: string;
  updated: string;
}

interface PaymentMethod {
  id: string;
  name: string;
  created: string;
  updated: string;
}

const Loads: React.FC = () => {
  const navigate = useNavigate();
  const [loads, setLoads] = useState<Load[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingLoad, setEditingLoad] = useState<Load | null>(null);

  const [newLoad, setNewLoad] = useState({
    name: "",
    volume: "",
    fromLoc: "",
    toLoc: "",
    InAdvanceMethod: false,
    telegram: "",
    paymentMethod: "",
    date: "",
    phoneNumber: "",
    car: "",
    price: "",
  });

  const [citySuggestions, setCitySuggestions] = useState<{
    from: City[];
    to: City[];
  }>({ from: [], to: [] });

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleLogout = () => {
    
      try {
        pb.authStore.clear();
        navigate("/login");
      } catch (error) {
        console.error("Logout error:", error);
        alert("Failed to log out");
      }
    }
  

  const fetchLoads = async () => {
    if (abortControllerRef.current) {

      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      setLoading(true);
      const records = await pb.collection("loads").getFullList<Load>({
        sort: "created",
        expand: "fromLoc,toLoc,user,paymentMethod",
        signal: abortControllerRef.current.signal,
      });


      if (!abortControllerRef.current.signal.aborted) {
        setLoads(records);
        setError(null);
      }
    } catch (err: any) {
      if (err.name === "AbortError") return;

      console.error("Failed to fetch loads:", err);
      setError("Failed to fetch loads");
    } finally {
      if (!abortControllerRef.current.signal.aborted) setLoading(false);
    }
  };

  const fetchCities = async () => {
    try {
      setCitiesLoading(true);
      const records = await pb.collection("cities").getFullList<City>({
        sort: "name",
      });
      setCities(records);
    } catch (err) {
      console.error("Failed to fetch cities:", err);
    } finally {
      setCitiesLoading(false);
    }
  };

  const fetchPaymentMethods = async () => {
    try {
      const records = await pb.collection("paymentMethods").getFullList<PaymentMethod>({
        sort: "name",
      });
      setPaymentMethods(records);
    } catch (err) {
      console.error("Failed to fetch payment methods:", err);
    }
  };

  useEffect(() => {
    fetchLoads();
    fetchCities();
    fetchPaymentMethods();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const getCityIdByName = (cityName: string): string | null => {
    const city = cities.find(c => c.name.toLowerCase() === cityName.toLowerCase());
    return city ? city.id : null;
  };

  const getCityNameById = (cityId: string): string => {
    const city = cities.find(c => c.id === cityId);
    return city ? city.name : cityId; 
  };

  const getCarNameById = (carId: string): string => {
    if (carId === "tent") return "Tent";
    if (carId === "ref") return "Ref";
    return "N/A";
  };

  const getPaymentMethodNameById = (paymentMethodId: string): string => {
    const paymentMethod = paymentMethods.find(p => p.id === paymentMethodId);
    return paymentMethod ? paymentMethod.name : paymentMethodId;
  };

  const isValidCarSelection = (carId: string): boolean => {
    if (!carId || carId.trim() === "") return true;
    return carId === "tent" || carId === "ref";
  };

  const searchCities = (query: string, field: 'from' | 'to') => {
    if (!query.trim()) {
      setCitySuggestions(prev => ({ ...prev, [field]: [] }));
      return;
    }

    const filtered = cities.filter(city =>
      city.name.toLowerCase().includes(query.toLowerCase())
    );
    setCitySuggestions(prev => ({ ...prev, [field]: filtered }));
  };

  const selectCity = (city: City, field: 'from' | 'to') => {
    if (field === 'from') {
      setNewLoad(prev => ({ ...prev, fromLoc: city.name }));
    } else {
      setNewLoad(prev => ({ ...prev, toLoc: city.name }));
    }
    setCitySuggestions(prev => ({ ...prev, [field]: [] }));
  };

  const selectCityForEdit = (city: City, field: 'from' | 'to') => {
    if (!editingLoad) return;
    
    if (field === 'from') {
      setEditingLoad(prev => prev ? { ...prev, fromLoc: city.name } : null);
    } else {
      setEditingLoad(prev => prev ? { ...prev, toLoc: city.name } : null);
    }
    setCitySuggestions(prev => ({ ...prev, [field]: [] }));
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this load?")) {
      try {
        await pb.collection("loads").delete(id);
        setLoads(loads.filter((load) => load.id !== id));
      } catch (error) {
        console.error("Failed to delete load:", error);
        alert("Failed to delete load");
      }
    }
  };

  const handleAddLoad = async () => {
    if (!newLoad.name) {
      alert("Please enter a name");
      return;
    }

    if (!newLoad.fromLoc) {
      alert("Please select from location");
      return;
    }

    if (!newLoad.toLoc) {
      alert("Please select to location");
      return;
    }

    const fromCityId = getCityIdByName(newLoad.fromLoc);
    const toCityId = getCityIdByName(newLoad.toLoc);

    if (!fromCityId) {
      alert(`City "${newLoad.fromLoc}" not found in database`);
      return;
    }

    if (!toCityId) {
      alert(`City "${newLoad.toLoc}" not found in database`);
      return;
    }

    if (newLoad.car && newLoad.car.trim() !== "" && !isValidCarSelection(newLoad.car)) {
      alert("Selected type is not valid. Please select Tent or Ref.");
      return;
    }

    try {
      const loadData: any = {
        name: newLoad.name,
        fromLoc: fromCityId,
        toLoc: toCityId,
        user: pb.authStore.model?.id,
        InAdvanceMethod: newLoad.InAdvanceMethod,
      };

      if (newLoad.volume && newLoad.volume.trim() !== "") loadData.volume = newLoad.volume;
      if (newLoad.telegram && newLoad.telegram.trim() !== "") loadData.telegram = newLoad.telegram;
      
      if (newLoad.paymentMethod && newLoad.paymentMethod.trim() !== "") {
        loadData.paymentMethod = newLoad.paymentMethod;
      }
      
      if (newLoad.date && newLoad.date.trim() !== "") loadData.date = newLoad.date;
      
      if (newLoad.phoneNumber && newLoad.phoneNumber.trim() !== "") {
        loadData.phoneNumber = newLoad.phoneNumber;
      }
      
      if (newLoad.car && newLoad.car.trim() !== "") {
        loadData.car = newLoad.car;
      }
      
      if (newLoad.price && newLoad.price.trim() !== "") loadData.price = newLoad.price;

      console.log("Sending data:", loadData);

      const record = await pb.collection("loads").create(loadData);
      console.log("Created record:", record);

      setIsAddModalOpen(false);
      setNewLoad({
        name: "",
        volume: "",
        fromLoc: "",
        toLoc: "",
        InAdvanceMethod: false,
        telegram: "",
        paymentMethod: "",
        date: "",
        phoneNumber: "",
        car: "",
        price: "",
      });
      setCitySuggestions({ from: [], to: [] });
      fetchLoads();
      alert("Load successfully added!");
    } catch (err: any) {
      console.error("Failed to add load:", err);
      console.error("Error details:", err.response);
      console.error("Error data:", err.data);
      
      if (err.data && err.data.data) {
        const fieldErrors = err.data.data;
        let errorMessage = "Failed to add load:\n";
        Object.keys(fieldErrors).forEach(field => {
          errorMessage += `${field}: ${fieldErrors[field].message}\n`;
        });
        alert(errorMessage);
      } else {
        alert(`Failed to add load: ${err.message}`);
      }
    }
  };

  const handleEditLoad = async () => {
    if (!editingLoad) return;
    
    if (!editingLoad.name) {
      alert("Please enter a name");
      return;
    }

    if (!editingLoad.fromLoc) {
      alert("Please select from location");
      return;
    }

    if (!editingLoad.toLoc) {
      alert("Please select to location");
      return;
    }
    
    const fromCityId = getCityIdByName(editingLoad.fromLoc);
    const toCityId = getCityIdByName(editingLoad.toLoc);

    if (!fromCityId) {
      alert(`City "${editingLoad.fromLoc}" not found in database`);
      return;
    }

    if (!toCityId) {
      alert(`City "${editingLoad.toLoc}" not found in database`);
      return;
    }

    if (editingLoad.car && editingLoad.car.trim() !== "" && !isValidCarSelection(editingLoad.car)) {
      alert("Selected type is not valid. Please select Tent or Ref.");
      return;
    }

    try {
      const loadData: any = {
        name: editingLoad.name,
        fromLoc: fromCityId,
        toLoc: toCityId,
        InAdvanceMethod: editingLoad.InAdvanceMethod,
      };

      if (editingLoad.volume && editingLoad.volume.trim() !== "") loadData.volume = editingLoad.volume;
      if (editingLoad.telegram && editingLoad.telegram.trim() !== "") loadData.telegram = editingLoad.telegram;
      
      if (editingLoad.paymentMethod && editingLoad.paymentMethod.trim() !== "") {
        loadData.paymentMethod = editingLoad.paymentMethod;
      }
      
      if (editingLoad.date && editingLoad.date.trim() !== "") loadData.date = editingLoad.date;
      
      if (editingLoad.phoneNumber && editingLoad.phoneNumber.trim() !== "") {
        loadData.phoneNumber = editingLoad.phoneNumber;
      }
      
      if (editingLoad.car && editingLoad.car.trim() !== "") {
        loadData.car = editingLoad.car;
      }
      
      if (editingLoad.price && editingLoad.price.trim() !== "") loadData.price = editingLoad.price;

      console.log("Updating data:", loadData);

      await pb.collection("loads").update(editingLoad.id, loadData);
      setIsEditModalOpen(false);

      setEditingLoad(null);
      setCitySuggestions({ from: [], to: [] });

      fetchLoads();
    } catch (err: any) {  
        alert(`Failed to update load: ${err.message}`);
    }
  };

  const openEditModal = (load: Load) => {
    const loadWithNames = {
      ...load,
      fromLoc: load.expand?.fromLoc?.name || getCityNameById(load.fromLoc) || load.fromLoc,
      toLoc: load.expand?.toLoc?.name || getCityNameById(load.toLoc) || load.toLoc,
      paymentMethod: load.paymentMethod, // ID ni saqlaymiz
      phoneNumber: typeof load.phoneNumber === 'object' 
        ? JSON.stringify(load.phoneNumber) 
        : load.phoneNumber || "",
    };
    setEditingLoad(loadWithNames);
    setIsEditModalOpen(true);
  };

  const handleCars = () => {
    navigate('/cars');
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Loads</h1>
        <div className="flex gap-5">
        <button
            className="bg-black text-white px-4 py-2 rounded"
            onClick={handleCars}
          >
            Cars
          </button>
          <button
            className="bg-black text-white px-4 py-2 rounded"
            onClick={handleLogout}
          >
            Log out
          </button>
          <button
            className="bg-black text-white px-4 py-2 rounded"
            onClick={() => setIsAddModalOpen(true)}
          >
            + add
          </button>
        </div>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-200 rounded-lg">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 border">id</th>
                <th className="px-4 py-2 border">name</th>
                <th className="px-4 py-2 border">user</th>
                <th className="px-4 py-2 border">Volume</th>
                <th className="px-4 py-2 border">From</th>
                <th className="px-4 py-2 border">To</th>
                <th className="px-4 py-2 border">In advance</th>
                <th className="px-4 py-2 border">Telegram</th>
                <th className="px-4 py-2 border">Payment</th>
                <th className="px-4 py-2 border">Date</th>
                <th className="px-4 py-2 border">Phone</th>
                <th className="px-4 py-2 border">type</th>
                <th className="px-4 py-2 border">price</th>
                <th className="px-4 py-2 border">created</th>
                <th className="px-4 py-2 border">Updated</th>
                <th className="px-4 py-2 border">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loads.map((load) => (
                <tr key={load.id} className="text-center">
                  <td className="px-2 py-1 border">{load.id}</td>
                  <td className="px-2 py-1 border">{load.name}</td>
                  <td className="px-2 py-1 border">
                    {load.expand?.user?.username ||
                      load.expand?.user?.name ||
                      load.expand?.user?.email ||
                      "N/A"}
                  </td>
                  <td className="px-2 py-1 border">{load.volume}</td>
                  <td className="px-2 py-1 border">
                    {load.expand?.fromLoc?.name || load.fromLoc || "N/A"}
                  </td>
                  <td className="px-2 py-1 border">
                    {load.expand?.toLoc?.name || load.toLoc || "N/A"}
                  </td>
                  <td className="px-2 py-1 border">
                    {load.InAdvanceMethod ? "Yes" : "No"}
                  </td>
                  <td className="px-2 py-1 border">
                    {load.telegram ? (
                      <a href={load.telegram} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">
                        Telegram
                      </a>
                    ) : "N/A"}
                  </td>
                  <td className="px-2 py-1 border">
                    {load.expand?.paymentMethod?.name || getPaymentMethodNameById(load.paymentMethod) || "N/A"}
                  </td>
                  <td className="px-2 py-1 border">{load.date || "N/A"}</td>
                  <td className="px-2 py-1 border">
                    {load.phoneNumber ? JSON.stringify(load.phoneNumber) : "N/A"}
                  </td>
                  <td className="px-2 py-1 border">
                    {getCarNameById(load.car)}
                  </td>
                  <td className="px-2 py-1 border">{load.price || "N/A"}</td>
                  <td className="px-2 py-1 border">{load.created}</td>
                  <td className="px-2 py-1 border">{load.updated}</td>
                  <td className="px-2 py-1 border flex justify-center gap-2">
                    <button 
                      className="p-1 border rounded"
                      onClick={() => openEditModal(load)}
                    >
                      edit
                    </button>
                    <button
                      className="p-1 border rounded bg-red-500 text-white"
                      onClick={() => handleDelete(load.id)}
                    >
                      delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Add New Load</h2>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Name *"
                value={newLoad.name}
                onChange={(e) =>
                  setNewLoad({ ...newLoad, name: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
                required
              />
              
              <input
                type="text"
                placeholder="Volume"
                value={newLoad.volume}
                onChange={(e) =>
                  setNewLoad({ ...newLoad, volume: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />

              <div className="relative">
                <input
                  type="text"
                  placeholder="From Location *"
                  value={newLoad.fromLoc}
                  onChange={(e) => {
                    setNewLoad({ ...newLoad, fromLoc: e.target.value });
                    searchCities(e.target.value, 'from');
                  }}
                  className="w-full border px-2 py-1 rounded"
                  required
                />
                {citySuggestions.from.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                    {citySuggestions.from.map(city => (
                      <div
                        key={city.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => selectCity(city, 'from')}
                      >
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="To Location *"
                  value={newLoad.toLoc}
                  onChange={(e) => {
                    setNewLoad({ ...newLoad, toLoc: e.target.value });
                    searchCities(e.target.value, 'to');
                  }}
                  className="w-full border px-2 py-1 rounded"
                  required
                />
                {citySuggestions.to.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                    {citySuggestions.to.map(city => (
                      <div
                        key={city.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => selectCity(city, 'to')}
                      >
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newLoad.InAdvanceMethod}
                  onChange={(e) =>
                    setNewLoad({ ...newLoad, InAdvanceMethod: e.target.checked })
                  }
                  className="border px-2 py-1 rounded"
                />
                <label>In Advance Method</label>
              </div>

              <input
                type="text"
                placeholder="Telegram URL"
                value={newLoad.telegram}
                onChange={(e) =>
                  setNewLoad({ ...newLoad, telegram: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />

              <select
                value={newLoad.paymentMethod}
                onChange={(e) =>
                  setNewLoad({ ...newLoad, paymentMethod: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              >
                <option value="">Select Payment Method</option>
                {paymentMethods.map(paymentMethod => (
                  <option key={paymentMethod.id} value={paymentMethod.id}>
                    {paymentMethod.name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                placeholder="Date"
                value={newLoad.date}
                onChange={(e) =>
                  setNewLoad({ ...newLoad, date: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />

              <input
                type="text"
                placeholder="Phone Number"
                value={newLoad.phoneNumber}
                onChange={(e) =>
                  setNewLoad({ ...newLoad, phoneNumber: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />

              <select
                value={newLoad.car}
                onChange={(e) =>
                  setNewLoad({ ...newLoad, car: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              >
                <option value="">Select Type</option>
                <option value="tent">Tent</option>
                <option value="ref">Ref</option>
              </select>

              <input
                type="text"
                placeholder="Price"
                value={newLoad.price}
                onChange={(e) =>
                  setNewLoad({ ...newLoad, price: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                className="px-4 py-2 border rounded"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setCitySuggestions({ from: [], to: [] });
                }}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-black text-white rounded"
                onClick={handleAddLoad}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {isEditModalOpen && editingLoad && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Edit Load</h2>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Name *"
                value={editingLoad.name}
                onChange={(e) =>
                  setEditingLoad({ ...editingLoad, name: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
                required
              />
              
              <input
                type="text"
                placeholder="Volume"
                value={editingLoad.volume}
                onChange={(e) =>
                  setEditingLoad({ ...editingLoad, volume: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />

              <div className="relative">
                <input
                  type="text"
                  placeholder="From Location *"
                  value={editingLoad.fromLoc}
                  onChange={(e) => {
                    setEditingLoad({ ...editingLoad, fromLoc: e.target.value });
                    searchCities(e.target.value, 'from');
                  }}
                  className="w-full border px-2 py-1 rounded"
                  required
                />
                {citySuggestions.from.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                    {citySuggestions.from.map(city => (
                      <div
                        key={city.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => selectCityForEdit(city, 'from')}
                      >
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="To Location *"
                  value={editingLoad.toLoc}
                  onChange={(e) => {
                    setEditingLoad({ ...editingLoad, toLoc: e.target.value });
                    searchCities(e.target.value, 'to');
                  }}
                  className="w-full border px-2 py-1 rounded"
                  required
                />
                {citySuggestions.to.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                    {citySuggestions.to.map(city => (
                      <div
                        key={city.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => selectCityForEdit(city, 'to')}
                      >
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingLoad.InAdvanceMethod}
                  onChange={(e) =>
                    setEditingLoad({ ...editingLoad, InAdvanceMethod: e.target.checked })
                  }
                  className="border px-2 py-1 rounded"
                />
                <label>In Advance Method</label>
              </div>

              <input
                type="text"
                placeholder="Telegram URL"
                value={editingLoad.telegram}
                onChange={(e) =>
                  setEditingLoad({ ...editingLoad, telegram: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />

              <select
                value={editingLoad.paymentMethod}
                onChange={(e) =>
                  setEditingLoad({ ...editingLoad, paymentMethod: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              >
                <option value="">Select Payment Method</option>
                {paymentMethods.map(paymentMethod => (
                  <option key={paymentMethod.id} value={paymentMethod.id}>
                    {paymentMethod.name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                placeholder="Date"
                value={editingLoad.date}
                onChange={(e) =>
                  setEditingLoad({ ...editingLoad, date: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />

              <input
                type="text"
                placeholder="Phone Number"
                value={editingLoad.phoneNumber}
                onChange={(e) =>
                  setEditingLoad({ ...editingLoad, phoneNumber: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />

              <select
                value={editingLoad.car}
                onChange={(e) =>
                  setEditingLoad({ ...editingLoad, car: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              >
                <option value="">Select Type</option>
                <option value="tent">Tent</option>
                <option value="ref">Ref</option>
              </select>

              <input
                type="text"
                placeholder="Price"
                value={editingLoad.price}
                onChange={(e) =>
                  setEditingLoad({ ...editingLoad, price: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                className="px-4 py-2 border rounded"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setCitySuggestions({ from: [], to: [] });
                }}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-black text-white rounded"
                onClick={handleEditLoad}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Loads;