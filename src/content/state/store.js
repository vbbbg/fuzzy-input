export const DEFAULT_GROUP_ID = 'default';

class Store {
  constructor() {
    this.state = {
      allGroups: [],
      datalist: [],
      elementRules: {},
      isEnabled: false,
      host: window.location.hostname,
    };
    this.listeners = [];
  }

  get(key) {
    return this.state[key];
  }

  set(key, value) {
    this.state[key] = value;
    this.notifyListeners();
  }

  update(newState) {
    this.state = { ...this.state, ...newState };
    this.notifyListeners();
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  notifyListeners() {
    this.listeners.forEach((listener) => listener(this.state));
  }
}

export const store = new Store();
