import apiClient from "./apiConfig";

export const apiCall = async (
  method,
  endPoint,
  data = null,
  params = null,
  headers = {}
) => {

  try {

    const response = await apiClient({
      method,
      url: endPoint,
      data,
      params,
      headers
    });

    return response.data;

  } catch (error) {

    console.error("API Error :", error);

    throw error;
  }
};