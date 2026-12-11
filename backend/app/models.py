from sqlalchemy import String, Integer, DateTime, Text, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
import datetime


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_name: Mapped[str] = mapped_column(String(255))
    repository_name: Mapped[str] = mapped_column(String(255))
    repository_path: Mapped[str] = mapped_column(String(1024))
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime, default=func.now()
    )
    analysis_status: Mapped[str] = mapped_column(String(50), default="pending")

    files: Mapped[list["File"]] = relationship("File", back_populates="project", cascade="all, delete-orphan")
    nodes: Mapped[list["Node"]] = relationship("Node", back_populates="project", cascade="all, delete-orphan")
    edges: Mapped[list["Edge"]] = relationship("Edge", back_populates="project", cascade="all, delete-orphan")
    chat_history: Mapped[list["ChatHistory"]] = relationship("ChatHistory", back_populates="project", cascade="all, delete-orphan")


class File(Base):
    __tablename__ = "files"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"))
    file_path: Mapped[str] = mapped_column(String(1024))
    file_name: Mapped[str] = mapped_column(String(255))
    language: Mapped[str] = mapped_column(String(50), default="python")
    total_lines: Mapped[int] = mapped_column(Integer, default=0)

    project: Mapped["Project"] = relationship("Project", back_populates="files")


class Node(Base):
    __tablename__ = "nodes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"))
    node_id: Mapped[str] = mapped_column(String(512), index=True)
    node_type: Mapped[str] = mapped_column(String(50))  # file | function | class | module
    name: Mapped[str] = mapped_column(String(255))
    file_path: Mapped[str] = mapped_column(String(1024))
    start_line: Mapped[int] = mapped_column(Integer, default=0)
    end_line: Mapped[int] = mapped_column(Integer, default=0)
    metadata_json: Mapped[str] = mapped_column(Text, default="{}")

    project: Mapped["Project"] = relationship("Project", back_populates="nodes")
    outgoing: Mapped[list["Edge"]] = relationship("Edge", foreign_keys="Edge.source_node_id", back_populates="source_node")
    incoming: Mapped[list["Edge"]] = relationship("Edge", foreign_keys="Edge.target_node_id", back_populates="target_node")


class Edge(Base):
    __tablename__ = "edges"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"))
    source_node_id: Mapped[str] = mapped_column(String(512), ForeignKey("nodes.node_id"))
    target_node_id: Mapped[str] = mapped_column(String(512), ForeignKey("nodes.node_id"))
    relationship_type: Mapped[str] = mapped_column(String(50))  # imports | calls | contains | inherits | depends_on
    confidence: Mapped[str] = mapped_column(String(20), default="confirmed")  # confirmed | inferred

    project: Mapped["Project"] = relationship("Project", back_populates="edges")
    source_node: Mapped["Node"] = relationship("Node", foreign_keys=[source_node_id], back_populates="outgoing")
    target_node: Mapped["Node"] = relationship("Node", foreign_keys=[target_node_id], back_populates="incoming")


class ChatHistory(Base):
    __tablename__ = "chat_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"))
    question: Mapped[str] = mapped_column(Text)
    answer: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=func.now())

    project: Mapped["Project"] = relationship("Project", back_populates="chat_history")
