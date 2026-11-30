import { useState } from "react";
import { SEO } from "../components/SEO";
import { Carousel } from "../components/Carousel";
import { Modal } from "../components/Modal";
import { Navbar } from "../components/Navbar";

const Index = () => {
  const [modalContent, setModalContent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const handleCardClick = (data: any) => {
    setModalContent(data);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalContent(null);
  };

  const handleNavigate = (index: number) => {
    setFocusedIndex(index);
  };

  return (
    <>
      <SEO
        title="Jesse Chetty - Game Developer, AI World-Builder & Creator"
        description="19-year-old South African game developer & AI builder (coding since age 10). Building living 3D Unreal Engine 5 worlds powered by a live AI Game Master."
        keywords="game developer, Unreal Engine 5, AI Game Master, C++, indie game studio, creator, South Africa, portfolio"
        canonicalUrl="https://jessechetty-my-portfolio.netlify.app"
      />

      <main className="min-h-screen gradient-hero">
        <Navbar focusedIndex={focusedIndex} onNavigate={handleNavigate} />

        <div className="pt-16">
          <Carousel
            onCardClick={handleCardClick}
            focusedIndex={focusedIndex}
            onFocusChange={setFocusedIndex}
          />
        </div>

        <Modal
          isOpen={isModalOpen}
          content={modalContent}
          onClose={closeModal}
        />
      </main>
    </>
  );
};

export default Index;
