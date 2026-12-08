using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Shift capacity, cash, board/drop. Put on Player root with KekeController.
/// </summary>
public class ShiftPassengerHold : MonoBehaviour
{
    public int capacity = 3;
    public int cash = 1500;

    public struct Pax
    {
        public string name;
        public string destination;
        public int fare;
    }

    readonly List<Pax> _onBoard = new List<Pax>();

    public int Count => _onBoard.Count;
    public bool CanBoard => _onBoard.Count < capacity;
    public IReadOnlyList<Pax> OnBoard => _onBoard;

    public event Action<int> OnCashChanged;
    public event Action OnBoardChanged;
    public event Action<string> OnToast;

    public bool TryBoard(string name, string dest, int fare)
    {
        if (!CanBoard) 
        {
            OnToast?.Invoke("Seats full");
            return false;
        }
        _onBoard.Add(new Pax { name = name, destination = dest, fare = fare });
        OnBoardChanged?.Invoke();
        OnToast?.Invoke("Boarded " + name + " → " + dest);
        return true;
    }

    public bool TryDrop(string destination)
    {
        for (int i = 0; i < _onBoard.Count; i++)
        {
            if (!string.Equals(_onBoard[i].destination, destination, StringComparison.OrdinalIgnoreCase))
                continue;
            var p = _onBoard[i];
            _onBoard.RemoveAt(i);
            cash += p.fare;
            OnCashChanged?.Invoke(cash);
            OnBoardChanged?.Invoke();
            OnToast?.Invoke("Drop " + p.name + " · +₦" + p.fare);
            return true;
        }
        return false;
    }
}
