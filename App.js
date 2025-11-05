import React, { useState, useEffect } from "react";
import { View, Button, Image, FlatList, Text, TouchableOpacity, StyleSheet } from "react-native";
import * as ImagePicker from "expo-image-picker";  // Para escolher imagens
import SHA1 from "crypto-js/sha1";

export default function App() {
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  // Configurações do Cloudinary
  const CLOUD_NAME = "dudqdcqnu";
  const UPLOAD_PRESET = "storage";
  const API_KEY = "682528268266151";
  const API_SECRET = "BmtjF8lPkIbkPP6nLIRAEQm-qUQ";

  // Função para pedir permissões para acessar a galeria
  const getPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync(); // Pedindo permissão diretamente no ImagePicker
    if (status !== 'granted') {
      alert('Desculpe, precisamos de permissão para acessar a galeria!');
    }
  };

  // Chama a função de permissão ao iniciar o app
  useEffect(() => {
    getPermission();
    loadImages(); // Carrega as imagens existentes ao iniciar o app
  }, []);

  // Função para carregar as imagens do Cloudinary
  const loadImages = async () => {
    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/resources/image`,
        {
          method: "GET",
          headers: {
            "Authorization": `Basic ${btoa(API_KEY + ":" + API_SECRET)}`, // Auth para acessar a API
          },
        }
      );
      const result = await response.json();
      
      if (result.resources) {
        // Mapeia as URLs das imagens retornadas pela API do Cloudinary
        const loadedImages = result.resources.map((resource) => ({
          url: resource.secure_url,
          public_id: resource.public_id,
        }));
        setImages(loadedImages); // Atualiza o estado com as imagens carregadas
      } else {
        alert("Erro ao carregar imagens.");
      }
    } catch (error) {
      console.error("Erro ao carregar as imagens do Cloudinary", error);
    }
  };

  // Função para selecionar a imagem da galeria
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri); // Exibe a imagem selecionada
    }
  };

  // Função para enviar a imagem para o Cloudinary
  const uploadImage = async (uri) => {
    try {
      setUploading(true);

      // Faz a requisição para obter o arquivo em formato blob
      const response = await fetch(uri);
      const blob = await response.blob();
      const data = new FormData();
      const publicId = `ifpe_${Date.now()}`;
      
      // Preenche os dados do formulário com a imagem e parâmetros necessários
      data.append("public_id", publicId);
      data.append("file", blob);
      data.append("upload_preset", UPLOAD_PRESET);
      data.append("folder", "ifpe");
      data.append("tags", "ifpeaula");

      // Faz o upload para o Cloudinary
      const upload = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
        method: "POST",
        body: data,
      });
      const result = await upload.json();

      // Se o upload for bem-sucedido, adiciona a nova imagem à lista
      if (result.secure_url) {
        const newImage = {
          url: result.secure_url,
          public_id: result.public_id,
        };
        setImages((prevImages) => [...prevImages, newImage]);
      } else {
        alert("Erro ao fazer upload");
      }
    } catch (error) {
      alert("Erro no upload!");
      console.log(error);
    } finally {
      setUploading(false);
    }
  };

  // Função para excluir a imagem do Cloudinary
  const deleteImage = async (publicId) => {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = SHA1(
        `public_id=${publicId}&timestamp=${timestamp}${API_SECRET}`
      ).toString();

      const formData = new FormData();
      formData.append("public_id", publicId);
      formData.append("signature", signature);
      formData.append("api_key", API_KEY);
      formData.append("timestamp", timestamp);

      // Faz a requisição para excluir a imagem no Cloudinary
      const del = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/destroy`,
        {
          method: "POST",
          body: formData,
        }
      );
      const result = await del.json();
      
      if (result.result === "ok") {
        setImages((prev) => prev.filter((img) => img.public_id !== publicId));
        alert("Imagem excluída com sucesso!");
      } else {
        alert("Erro ao excluir no Cloudinary!");
      }
    } catch (error) {
      console.log("Erro ao excluir", error);
      alert("Não foi possível excluir");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Atividade 07 - Upload de Imagem</Text>
      
      {/* Botão para selecionar imagem */}
      <Button title={uploading ? "Enviando..." : "Escolher Imagem"} onPress={pickImage} />
      
      {/* Exibir a imagem selecionada */}
      {selectedImage && <Image source={{ uri: selectedImage }} style={styles.selectedImage} />}
      
      {/* Botão para enviar a imagem para o Cloudinary */}
      {selectedImage && (
        <Button title="Enviar" onPress={() => uploadImage(selectedImage)} disabled={uploading} />
      )}

      {/* Lista de imagens enviadas */}
      <FlatList
        data={images}
        keyExtractor={(item) => item.public_id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Image source={{ uri: item.url }} style={styles.image} />
            <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteImage(item.public_id)}>
              <Text style={{ color: "#fff" }}>Excluir</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 40, paddingHorizontal: 10, backgroundColor: '#f2f2f2' },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 20, textAlign: 'center' },
  selectedImage: { width: 250, height: 250, marginVertical: 20, alignSelf: 'center', borderRadius: 10 },
  item: { marginVertical: 10, backgroundColor: "#eee", padding: 10, borderRadius: 10, alignItems: "center" },
  image: { width: 200, height: 200, borderRadius: 10 },
  deleteBtn: { marginTop: 10, backgroundColor: "red", padding: 10, borderRadius: 8 },
});
