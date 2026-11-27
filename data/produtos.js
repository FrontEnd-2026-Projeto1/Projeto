export const products = Object.freeze([
    {
        id: "relogio-minimalista",
        name: "Relógio Minimalista",
        category: "Acessórios",
        description: "Relógio elegante com pulseira em couro sintético.",
        price: 14990,
        image: "../Imgs/relogio-mini.avif",
        stock: 10
    },
    {
        id: "fone-bluetooth-pro",
        name: "Fone Bluetooth Pro",
        category: "Tecnologia",
        description: "Som estéreo de alta fidelidade com conexão sem fio.",
        price: 22990,
        image: "../Imgs/headset.avif",
        stock: 10
    },
    {
        id: "tenis-runner",
        name: "Tênis Esportivo Runner",
        category: "Calçados",
        description: "Para corridas leves, caminhadas e uso diário.",
        price: 9990,
        image: "../Imgs/tenis-vermelho.avif",
        stock: 10
    },
    {
        id: "oculos-classic",
        name: "Óculos de Sol Classic",
        category: "Acessórios",
        description: "Proteção UV400 em uma armação resistente.",
        price: 9990,
        image: "../Imgs/oculos-escuros.avif",
        stock: 10
    },
    {
        id: "tenis-impermeavel",
        name: "Tênis Impermeável",
        category: "Calçados",
        description: "Design moderno e conforto para qualquer clima.",
        price: 19990,
        image: "../Imgs/tenis-preto.avif",
        stock: 10
    },
    {
        id: "camera-instantanea",
        name: "Câmera Instantânea",
        category: "Tecnologia",
        description: "Capture e imprima fotos para guardar momentos.",
        price: 39900,
        image: "../Imgs/camera.avif",
        stock: 10
    },
    {
        id: "perfume-classico",
        name: "Perfume Clássico",
        category: "Bem-estar",
        description: "Fragrância marcante para acompanhar o seu dia.",
        price: 9990,
        image: "../Imgs/perfume.avif",
        stock: 10
    },
    {
        id: "headset-fio",
        name: "Headset com Fio",
        category: "Tecnologia",
        description: "Áudio confortável para computador e consoles.",
        price: 19990,
        image: "../Imgs/headset-fio.avif",
        stock: 10
    },
    {
        id: "smartwatch-fit",
        name: "Smartwatch Fit",
        category: "Tecnologia",
        description: "Acompanhe sua rotina com praticidade no pulso.",
        price: 31990,
        image: "../Imgs/relogio-digital.avif",
        stock: 10
    },
    {
        id: "laranja",
        name: "Laranja Fresquinha",
        category: "Bem-estar",
        description: "Fruta tropical saborosa e rica em vitamina C.",
        price: 990,
        image: "../Imgs/laranja.avif",
        stock: 10
    }
]);

export function getProduct(productId) {
    return products.find((product) => product.id === productId) ?? null;
}
