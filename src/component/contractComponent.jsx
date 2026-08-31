import * as React from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  TextField,
  Tooltip,
} from "@mui/material";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EmptyState from "./emptyState";
import {
  fetchContractByDocumentId,
  fetchContractById,
  updateContract,
  updateContractByDocumentId,
} from "../api/contractApi";

const makeId = () => Math.random().toString(36).slice(2);
const isNumericId = (value) => /^\d+$/.test(String(value || ""));

const defaultItems = [];
const CONTRACT_DOCUMENT_ID = "cxb1gzfwrv3b5hvvgqp83ug1";

/**
 * Inline editable tiered list:
 * 1. Item
 *    a. Sub item
 *       * Note
 */
const ContractComponent = React.forwardRef(function ContractComponent(
  { initialItems = defaultItems, onItemsChange, contractDocumentId, contractId },
  ref,
) {
  const [items, setItems] = React.useState(initialItems);
  const [draftItems, setDraftItems] = React.useState(initialItems);
  const [isEditing, setIsEditing] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;
    const loadContract = async () => {
      let record = null;
      if (contractDocumentId) {
        const data = await fetchContractByDocumentId(contractDocumentId, {
          populate: "*",
        });
        record = data?.data?.[0] || data?.[0] || null;
      } else if (contractId) {
        const data = await fetchContractById(contractId, { populate: "*" });
        record = data?.data || data;
      } else if (CONTRACT_DOCUMENT_ID) {
        const data = await fetchContractByDocumentId(CONTRACT_DOCUMENT_ID, {
          populate: "*",
        });
        record = data?.data?.[0] || data?.[0] || null;
      }

      const attributes = record?.attributes || record || {};
      const nextItems = Array.isArray(attributes?.content)
        ? attributes.content
        : Array.isArray(attributes?.items)
          ? attributes.items
          : [];
      if (isMounted) {
        setItems(nextItems);
        setDraftItems(nextItems);
        onItemsChange?.(nextItems);
      }
    };

    loadContract().catch((error) => {
      console.error("Failed to load contract items:", error);
    });

    return () => {
      isMounted = false;
    };
  }, [contractDocumentId, contractId, onItemsChange]);

  const updateItemText = (itemId, text) => {
    setDraftItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, text } : item)),
    );
  };

  const updateSubItemText = (itemId, subId, text) => {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              subItems: item.subItems.map((sub) =>
                sub.id === subId ? { ...sub, text } : sub,
              ),
            }
          : item,
      ),
    );
  };

  const updateNoteText = (itemId, subId, noteId, text) => {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              subItems: item.subItems.map((sub) =>
                sub.id === subId
                  ? {
                      ...sub,
                      notes: sub.notes.map((note) =>
                        note.id === noteId ? { ...note, text } : note,
                      ),
                    }
                  : sub,
              ),
            }
          : item,
      ),
    );
  };

  const addItem = () => {
    setDraftItems((prev) => [
      ...prev,
      { id: makeId(), text: "New item", subItems: [] },
    ]);
  };

  const removeItem = (itemId) => {
    setDraftItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const addSubItem = (itemId) => {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              subItems: [
                ...item.subItems,
                { id: makeId(), text: "New sub item", notes: [] },
              ],
            }
          : item,
      ),
    );
  };

  const removeSubItem = (itemId, subId) => {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              subItems: item.subItems.filter((sub) => sub.id !== subId),
            }
          : item,
      ),
    );
  };

  const addNote = (itemId, subId) => {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              subItems: item.subItems.map((sub) =>
                sub.id === subId
                  ? {
                      ...sub,
                      notes: [
                        ...sub.notes,
                        { id: makeId(), text: "New note" },
                      ],
                    }
                  : sub,
              ),
            }
          : item,
      ),
    );
  };

  const removeNote = (itemId, subId, noteId) => {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              subItems: item.subItems.map((sub) =>
                sub.id === subId
                  ? {
                      ...sub,
                      notes: sub.notes.filter((note) => note.id !== noteId),
                    }
                  : sub,
              ),
            }
          : item,
      ),
    );
  };

  const handleOpen = () => {
    setDraftItems(items);
    setIsEditing(true);
  };

  const handleClose = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    const nextItems = draftItems;
    setItems(nextItems);
    onItemsChange?.(nextItems);
    setIsEditing(false);
    try {
      if (contractDocumentId && !isNumericId(contractDocumentId)) {
        try {
          await updateContractByDocumentId(contractDocumentId, {
            content: nextItems,
          });
        } catch (error) {
          if (contractId) {
            await updateContract(contractId, { content: nextItems });
          } else {
            throw error;
          }
        }
      } else if (contractId || isNumericId(contractDocumentId)) {
        const identifier = contractId || contractDocumentId;
        await updateContract(identifier, { content: nextItems });
      } else {
        throw new Error("Missing contract identifier");
      }
    } catch (error) {
      console.error("Failed to save contract items:", error);
    }
  };

  React.useImperativeHandle(ref, () => ({
    openEditor: handleOpen,
  }));

  return (
    <>
      <Box sx={{ width: "100%", display: "flex", justifyContent: "center", flex: 1, }}>
        <Box sx={{ width: "100%", flex: 1, p: 2, display: "flex", flexDirection: "column", gap: 2, }}>
          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }} style={{ flex: 1, display: "flex", flexDirection: "column", borderRadius: 10, }}>
            <StaticList items={items} onAdd={handleOpen} />
          </Paper>
        </Box>
      </Box>
      <Dialog open={isEditing} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>Edit Contract Items</DialogTitle>
        <DialogContent dividers>
          <EditableList
            items={draftItems}
            onAddItem={addItem}
            onRemoveItem={removeItem}
            onAddSubItem={addSubItem}
            onRemoveSubItem={removeSubItem}
            onAddNote={addNote}
            onRemoveNote={removeNote}
            onUpdateItem={updateItemText}
            onUpdateSubItem={updateSubItemText}
            onUpdateNote={updateNoteText}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
});

export default ContractComponent;

function InlineText({ value, onChange }) {
  return (
    <TextField
      value={value}
      onChange={(event) => onChange(event.target.value)}
      variant="standard"
      InputProps={{ disableUnderline: true }}
      sx={{
        flex: 1,
        "& input": { color: "inherit", fontSize: 14, padding: 0 },
      }}
    />
  );
}

function StaticList({ items, onAdd }) {
  if (!items.length) {
    return (
      <EmptyState
        minHeight={220}
        icon={<AddCircleOutlineIcon sx={{ fontSize: 42, opacity: 0.8 }} />}
        action={<Button variant="contained" size="small" onClick={onAdd}>Add Item</Button>}
      >
        Please add your contract item
      </EmptyState>
    );
  }

  return (
    <ol style={{ margin: 0, paddingLeft: "1.5rem",flex: 1, }}>
      {items.map((item, index) => (
        <li
          key={item.id}
          style={{
            marginBottom: "0.75rem",
            paddingBottom: "0.75rem",
            borderBottom:
              index === items.length - 1 ? "none" : "1px solid #2a2a2a",
          }}
        >
          <span>{item.text}</span>
          {item.subItems.length > 0 && (
            <ol
              style={{
                listStyleType: "lower-alpha",
                marginTop: "0.5rem",
                paddingLeft: "1.5rem",
              }}
            >
              {item.subItems.map((sub) => (
                <li key={sub.id} style={{ marginBottom: "0.5rem" }}>
                  <span>{sub.text}</span>
                  {sub.notes.length > 0 && (
                    <ul
                      style={{
                        listStyleType: "disc",
                        marginTop: "0.5rem",
                        paddingLeft: "1.5rem",
                      }}
                    >
                      {sub.notes.map((note) => (
                        <li key={note.id} style={{ marginBottom: 4 }}>
                          <span>{note.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ol>
  );
}

function EditableList({
  items,
  onAddItem,
  onRemoveItem,
  onAddSubItem,
  onRemoveSubItem,
  onAddNote,
  onRemoveNote,
  onUpdateItem,
  onUpdateSubItem,
  onUpdateNote,
}) {
  return (
    <Box className="editable-list" >
      <ol style={{ margin: 0, paddingLeft: "1.5rem" }}>
        {items.map((item, index) => (
          <li
            key={item.id}
            style={{
              marginBottom: "0.75rem",
              paddingBottom: "0.75rem",
              borderBottom:
                index === items.length - 1 ? "none" : "1px solid #2a2a2a",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1,
              }}
            >
              <Box sx={{ flex: 1, pr: 1 }}>
                <InlineText
                  value={item.text}
                  onChange={(value) => onUpdateItem(item.id, value)}
                />
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <Tooltip title="Add sub item" arrow>
                  <IconButton
                    size="small"
                    onClick={() => onAddSubItem(item.id)}
                    sx={{ borderRadius: "999px", p: "6px", color: "#ffffff" }}
                  >
                    <AddCircleOutlineIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Remove item" arrow>
                  <IconButton
                    size="small"
                    onClick={() => onRemoveItem(item.id)}
                    sx={{ borderRadius: "999px", p: "6px", color: "#ffffff" }}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>

            {item.subItems.length > 0 && (
              <ol
                style={{
                  listStyleType: "lower-alpha",
                  marginTop: "0.5rem",
                  paddingLeft: "1.5rem",
                }}
              >
                {item.subItems.map((sub) => (
                  <li key={sub.id} style={{ marginBottom: "0.5rem" }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                      }}
                    >
                      <Box sx={{ flex: 1, pr: 1 }}>
                        <InlineText
                          value={sub.text}
                          onChange={(value) =>
                            onUpdateSubItem(item.id, sub.id, value)
                          }
                        />
                      </Box>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                        <Tooltip title="Add note" arrow>
                          <IconButton
                            size="small"
                            onClick={() => onAddNote(item.id, sub.id)}
                            sx={{
                              borderRadius: "999px",
                              p: "6px",
                              color: "#ffffff",
                            }}
                          >
                            <AddCircleOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Remove sub item" arrow>
                          <IconButton
                            size="small"
                            onClick={() => onRemoveSubItem(item.id, sub.id)}
                            sx={{
                              borderRadius: "999px",
                              p: "6px",
                              color: "#ffffff",
                            }}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>

                    {sub.notes.length > 0 && (
                      <ul
                        style={{
                          listStyleType: "disc",
                          marginTop: "0.5rem",
                          paddingLeft: "1.5rem",
                        }}
                      >
                        {sub.notes.map((note) => (
                          <li key={note.id} style={{ marginBottom: 4 }}>
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 1,
                              }}
                            >
                              <Box sx={{ flex: 1, pr: 1 }}>
                                <InlineText
                                  value={note.text}
                                  onChange={(value) =>
                                    onUpdateNote(item.id, sub.id, note.id, value)
                                  }
                                />
                              </Box>
                              <Tooltip title="Remove note" arrow>
                                <IconButton
                                  size="small"
                                  onClick={() =>
                                    onRemoveNote(item.id, sub.id, note.id)
                                  }
                                  sx={{
                                    borderRadius: "999px",
                                    p: "6px",
                                    color: "#ffffff",
                                  }}
                                >
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>

      <Box sx={{ mt: 2 }}>
        <Button
          variant="contained"
          size="small"
          fullWidth
          onClick={onAddItem}
        >
          Add Item
        </Button>
      </Box>
    </Box>
  );
}
