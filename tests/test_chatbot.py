import unittest
from unittest.mock import patch

import chatbot


class ChatbotApiTests(unittest.TestCase):
    def setUp(self):
        self.client = chatbot.app.test_client()

    def test_homepage_renders_chat_interface(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"College help desk", response.data)
        self.assertIn(b'id="chat-form"', response.data)

    @patch("chatbot.answer_question")
    def test_chat_returns_answer_and_sources(self, answer_question):
        answer_question.return_value = {
            "answer": "Exams begin next week.",
            "sources": [{"document": "circular_001.pdf", "page": 2}],
        }

        response = self.client.post(
            "/api/chat", json={"message": " When do exams begin? "}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.get_json(),
            {
                "answer": "Exams begin next week.",
                "sources": [{"document": "circular_001.pdf", "page": 2}],
            },
        )
        answer_question.assert_called_once_with("When do exams begin?")

    def test_chat_rejects_empty_or_invalid_messages(self):
        for payload in ({}, {"message": "  "}, {"message": 12}):
            with self.subTest(payload=payload):
                response = self.client.post("/api/chat", json=payload)

                self.assertEqual(response.status_code, 400)
                self.assertIn("error", response.get_json())

    def test_chat_rejects_messages_over_limit(self):
        response = self.client.post(
            "/api/chat", json={"message": "a" * (chatbot.MAX_MESSAGE_LENGTH + 1)}
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())


if __name__ == "__main__":
    unittest.main()
