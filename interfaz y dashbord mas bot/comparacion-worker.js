'use strict';
importScripts('modelo-ciclon.js');

let model;

self.onmessage = ({ data }) => {
  try {
    if (data.type === 'load') {
      model = AmbientiaModel.create(data.catalogue, data.definition);
      return;
    }
    const { origin, target, lens, locality } = data;
    self.postMessage({ id: data.id, result: model.compareCountries(origin, target, lens, locality) });
  } catch (error) {
    self.postMessage({ id: data.id, error: error.message });
  }
};
